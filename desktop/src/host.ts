import { randomUUID } from 'node:crypto'
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

import type {
  Attachment, Bot, BotStatus, ChatMessage, ClientCommand, EngineId, EngineInfo, PendingRequest, ServerEvent, Snapshot, Upload, User
} from '../../web/shared/protocol.ts'
import type { PermissionChoice } from './engines/types.ts'
import { findBotFiles, insideUrl } from './safe-files.ts'
import { loadData, saveData, type ArchivedChat, type DeskData } from './disk.ts'
import type { Engine, EngineStatus, TurnHooks } from './engines/types.ts'

export interface HostOptions {
  dataDir: string
  cwd?: string
  engines: Record<EngineId, Engine>
  /** Si viene de HERMESBOT_ENGINE, manda sobre lo guardado en este arranque. */
  engineId?: EngineId
}

const WEB_ONLY = 'Eso está en la versión web. En este Mac, sin servidor, las herramientas salen de los MCP y las habilidades que ya tengas (la carpeta .claude, o las de Hermes).'

export class DesktopHost {
  private data: DeskData
  private checking = true
  private sink: (ev: ServerEvent) => void = () => undefined
  private readonly aborts = new Map<string, AbortController>()
  private readonly pending = new Map<string, (value: { t: 'approval'; choice: PermissionChoice } | { t: 'text'; text: string | null }) => void>()
  private readonly pendingNames = new Map<string, string>()
  private readonly requests: PendingRequest[] = []
  private readonly labels = new Map<string, BotStatus>()
  private readonly statuses = new Map<EngineId, { ready: boolean; detail: string; apiKeyWarning?: string }>()

  constructor(private opts: HostOptions) {
    this.data = loadData(opts.dataDir)

    if (opts.engineId) this.data.engineId = opts.engineId
  }

  /** La ventana ya escucha. Los eventos anteriores no hacen falta: el snapshot va al día. */
  setSink(sink: (ev: ServerEvent) => void) {
    this.sink = sink
  }

  async init() {
    await this.refresh()
  }

  snapshot(): Snapshot {
    const info = this.engineInfo()

    return {
      me: this.data.user,
      users: [this.data.user],
      bots: this.data.bots,
      messages: this.data.messages,
      status: Object.fromEntries(this.data.bots.map(bot => [bot.id, this.labels.get(bot.id) ?? { state: 'idle' as const }])),
      requests: [...this.requests],
      online: [this.data.user.id],
      hermes: this.hermesState(),
      hermesDetail: info.detail,
      routines: [],
      history: this.history(),
      engine: info
    }
  }

  handle(cmd: ClientCommand) {
    switch (cmd.t) {
      case 'visible':
      case 'typing':
        return
      case 'send':
        return void this.send(cmd.botId, String(cmd.text ?? ''), cmd.uploads)
      case 'stop':
        this.aborts.get(cmd.botId)?.abort()

        return
      case 'retry':
        return this.redo(cmd.botId)
      case 'edit':
        return this.redo(cmd.botId, { id: cmd.id, text: cmd.text })
      case 'hermes.retry':
        return void this.refresh()
      case 'engine.set':
        return void this.switchEngine(cmd.id)
      case 'chat.new':
        return this.newChat(cmd.botId)
      case 'chat.open':
        return this.openChat(cmd.id)
      case 'chat.restore':
        return this.restoreChat(cmd.id)
      case 'chat.rename':
        return this.renameChat(cmd.id, cmd.title)
      case 'chat.delete':
        return this.deleteChat(cmd.id)
      case 'approve': {
        const choice: PermissionChoice = cmd.choice === 'deny' ? 'deny' : cmd.choice === 'session' ? 'session' : cmd.choice === 'always' ? 'always' : 'allow'

        if (choice === 'always') {
          const name = this.pendingNames.get(cmd.reqId)

          if (name && !this.data.alwaysAllow.includes(name)) {
            this.data.alwaysAllow = [...this.data.alwaysAllow, name]
            this.save()
          }
        }

        return this.answer(cmd.reqId, { t: 'approval', choice })
      }
      case 'clarify':
        return this.answer(cmd.reqId, { t: 'text', text: cmd.answer })
      case 'secret':
        return this.answer(cmd.reqId, { t: 'text', text: cmd.value })
      case 'user.save':
        return this.saveUser(cmd)
      case 'user.delete':
        return this.toast('En el escritorio solo está tu cuenta, y no se puede borrar.', true)
      case 'bot.save':
        return this.saveBot(cmd)
      case 'bot.delete':
        return this.deleteBot(cmd.id)
      case 'model.get':
        return this.sendModel()
      case 'model.key':
      case 'model.set':
      case 'model.disconnect':
      case 'login.start':
      case 'bot.model':
        return this.toast('Sin servidor, el motor se elige en Ajustes → Motor. El de inicio es Hermes. Las cuentas y los modelos de la web se usan al conectar el servidor.', true)
      case 'login.cancel':
        return
      case 'apps.get':
        this.sink({ t: 'apps', apps: [] })

        return this.toast(WEB_ONLY)
      case 'caps.get':
        return this.sink({ t: 'caps', caps: { toolsets: [], skills: [] } })
      case 'capturer.get':
        return this.sink({ t: 'capturer', state: { on: false, groups: '', notion: '', items: [] } })
      case 'widgets.get':
        return this.sink({ t: 'widgets', widgets: [] })
      case 'backup.list':
        this.sink({ t: 'backups', list: [], auto: false })

        return this.toast('En el escritorio las conversaciones ya están en este Mac, en la carpeta de datos de hermesBot. Las copias de la web siguen en la web.')
      default:
        if (cmd.t.startsWith('app.') || cmd.t.startsWith('telegram') || cmd.t.startsWith('whatsapp') || cmd.t.startsWith('widget') || cmd.t.startsWith('capturer') || cmd.t.startsWith('cap.') || cmd.t.startsWith('backup') || cmd.t === 'routine') {
          this.toast(WEB_ONLY)
        }
    }
  }

  private async refresh() {
    this.checking = true
    this.publish()

    const ids = Object.keys(this.opts.engines) as EngineId[]
    const found = await Promise.all(ids.map(async id => {
      const status = await this.opts.engines[id].check().catch((error): EngineStatus => ({
        id,
        label: this.opts.engines[id].label,
        ready: false,
        detail: error instanceof Error ? error.message : 'No pude comprobar el motor.'
      }))

      return [id, status] as const
    }))

    for (const [id, status] of found) {
      this.statuses.set(id, { ready: status.ready, detail: status.detail, apiKeyWarning: status.apiKeyWarning })
    }

    this.checking = false
    this.publish()
  }

  private async switchEngine(id: EngineId) {
    if (id === this.data.engineId) return

    for (const ctrl of this.aborts.values()) ctrl.abort()

    this.data.engineId = id
    this.save()
    await this.refresh()
    this.toast(`Motor: ${this.opts.engines[id].label}.`)
  }

  private engineInfo(): EngineInfo {
    const id = this.data.engineId
    const status = this.statuses.get(id)
    const engine = this.opts.engines[id]

    return {
      id,
      label: engine.label,
      detail: this.checking ? 'Comprobando el motor…' : (status?.detail ?? engine.blurb),
      ready: !this.checking && !!status?.ready,
      apiKeyWarning: status?.apiKeyWarning,
      choices: (Object.keys(this.opts.engines) as EngineId[]).map(key => {
        const item = this.statuses.get(key)
        const short = item?.detail.split('\n')[0] || this.opts.engines[key].blurb

        return {
          id: key,
          label: this.opts.engines[key].label,
          detail: item?.ready ? this.opts.engines[key].blurb : short,
          ready: !!item?.ready
        }
      })
    }
  }

  private hermesState() {
    if (this.checking) return 'connecting' as const

    return this.statuses.get(this.data.engineId)?.ready ? 'connected' as const : 'offline' as const
  }

  private publish() {
    const info = this.engineInfo()

    this.sink({ t: 'engine', info })
    this.sink({ t: 'hermes', state: this.hermesState(), detail: info.detail })
  }

  private history() {
    return this.data.archive
      .map(chat => ({
        id: chat.id,
        botId: chat.botId,
        title: chat.title,
        ts: chat.ts,
        count: chat.messages.filter(m => m.role !== 'notice').length
      }))
      .sort((a, b) => b.ts - a.ts)
  }

  private bot(id: string) {
    return this.data.bots.find(b => b.id === id)
  }

  private sessionKey(botId: string) {
    return `${this.data.engineId}:${botId}`
  }

  private save() {
    saveData(this.opts.dataDir, this.data)
  }

  private toast(text: string, error = false) {
    this.sink({ t: 'toast', text, error })
  }

  private upsert(botId: string, msg: ChatMessage) {
    const list = this.data.messages[botId] ?? []
    const at = list.findIndex(m => m.id === msg.id)

    this.data.messages[botId] = at === -1 ? [...list, msg] : list.map(m => (m.id === msg.id ? msg : m))
  }

  private emitMsg(botId: string, msg: ChatMessage) {
    this.upsert(botId, msg)
    this.sink({ t: 'msg', botId, msg: structuredClone(msg) })
  }

  private setStatus(botId: string, status: BotStatus) {
    this.labels.set(botId, status)
    this.sink({ t: 'status', botId, status })
  }

  private notice(botId: string, text: string, error = false) {
    this.emitMsg(botId, { id: randomUUID(), role: 'notice', text, error: error || undefined, ts: Date.now() })
    this.save()
  }

  private busy(botId: string) {
    return this.aborts.has(botId)
  }

  private async send(botId: string, raw: string, uploads?: Upload[], echo = true) {
    const bot = this.bot(botId)
    const text = raw.trim().slice(0, 20_000)

    if (!bot || this.busy(botId)) {
      if (bot && this.busy(botId)) this.toast('El bot está trabajando. Espera a que termine o páralo antes.', true)

      return
    }

    const files = this.takeFiles(uploads)

    if (!text && !files.length) return

    if (echo) {
      const attachments: Attachment[] = files.map(file => ({
        id: randomUUID(),
        name: file.name,
        kind: /\.(png|jpe?g|gif|webp)$/i.test(file.name) ? 'image' as const : 'file' as const,
        size: file.size,
        preview: file.preview,
        url: file.url
      }))

      this.emitMsg(botId, {
        id: randomUUID(),
        role: 'user',
        authorId: this.data.user.id,
        text,
        attachments: attachments.length ? attachments : undefined,
        ts: Date.now()
      })
      this.save()
    }

    await this.turn(bot, text || 'Mira los archivos que te adjunto.', files)
  }

  private takeFiles(uploads?: Upload[]) {
    const dir = join(this.opts.dataDir, 'adjuntos')
    const out: { name: string; path: string; size: number; preview?: string; url?: string }[] = []

    for (const upload of (uploads ?? []).slice(0, 6)) {
      if (!upload || typeof upload.data !== 'string' || !upload.data.startsWith('data:') || upload.data.length > 11_500_000) continue

      const comma = upload.data.indexOf(',')
      const bytes = Buffer.from(upload.data.slice(comma + 1), 'base64')

      if (!bytes.length || bytes.length > 8_000_000) continue

      const name = String(upload.name || 'archivo').replace(/[^\w.\-]+/g, '_').slice(0, 80) || 'archivo'
      const preview = typeof upload.preview === 'string' && upload.preview.startsWith('data:image/') && upload.preview.length < 200_000
        ? upload.preview
        : undefined

      mkdirSync(dir, { recursive: true })

      const path = join(dir, `${Date.now()}-${randomUUID().slice(0, 8)}-${name}`)

      writeFileSync(path, bytes)

      out.push({ name, path, size: bytes.length, preview, url: insideUrl(this.opts.dataDir, path) ?? undefined })
    }

    return out
  }

  private async turn(bot: Bot, text: string, files: { name: string; path: string }[]) {
    const ctrl = new AbortController()

    this.aborts.set(bot.id, ctrl)
    this.setStatus(bot.id, { state: 'thinking', label: 'Pensando…' })

    const msg: ChatMessage = { id: randomUUID(), role: 'assistant', text: '', tools: [], streaming: true, ts: Date.now() }

    this.emitMsg(bot.id, msg)

    const hooks: TurnHooks = {
      onSession: id => {
        this.data.sessions[this.sessionKey(bot.id)] = id
      },
      onText: delta => {
        msg.text += delta
        this.sink({ t: 'delta', botId: bot.id, id: msg.id, text: delta })
        this.setStatus(bot.id, { state: 'working', label: 'Escribiendo…' })
      },
      onToolStart: tool => {
        msg.tools = [...(msg.tools ?? []).filter(item => item.id !== tool.id), { ...tool, status: 'running' }]
        this.emitMsg(bot.id, msg)
        this.setStatus(bot.id, { state: 'working', label: tool.label })
      },
      onToolEnd: tool => {
        const list = msg.tools ?? []
        const found = list.find(item => item.id === tool.id) ?? [...list].reverse().find(item => item.status === 'running')

        if (found) found.status = tool.status

        this.emitMsg(bot.id, msg)
      },
      onPermission: req => this.askPermission(bot.id, req, ctrl.signal),
      onClarify: req => this.askText(bot.id, { ...req, kind: 'clarify', title: 'El bot tiene una duda', question: req.question, choices: req.choices }, ctrl.signal),
      onSecret: req => this.askText(bot.id, { ...req, kind: 'secret', title: req.title }, ctrl.signal)
    }

    let failure = ''

    try {
      const result = await this.opts.engines[this.data.engineId].run({
        botId: bot.id,
        botName: bot.name,
        persona: bot.persona,
        text,
        files,
        sessionId: this.data.sessions[this.sessionKey(bot.id)],
        alwaysAllow: this.data.alwaysAllow,
        cwd: this.opts.cwd || homedir(),
        signal: ctrl.signal
      }, hooks)

      if (result.sessionId) this.data.sessions[this.sessionKey(bot.id)] = result.sessionId
    } catch (error) {
      if (!ctrl.signal.aborted) failure = error instanceof Error ? error.message : 'El motor no pudo responder.'
    } finally {
      this.aborts.delete(bot.id)
      this.dropPending()
      msg.streaming = false

      for (const tool of msg.tools ?? []) {
        if (tool.status === 'running') tool.status = ctrl.signal.aborted ? 'done' : 'error'
      }

      if (!msg.text.trim() && !msg.tools?.length) {
        this.data.messages[bot.id] = (this.data.messages[bot.id] ?? []).filter(item => item.id !== msg.id)
        this.sink({ t: 'msg.gone', botId: bot.id, id: msg.id })
      } else {
        this.emitMsg(bot.id, msg)
      }

      if ((this.data.messages[bot.id] ?? []).some(item => item.id === msg.id)) this.attachBotFiles(bot.id, msg)
      this.setStatus(bot.id, { state: 'idle', lastActive: Date.now() })
      this.save()
    }

    if (failure) this.notice(bot.id, failure, true)
  }

  private askPermission(botId: string, req: { id: string; name: string; title: string; command?: string; detail?: string }, signal: AbortSignal) {
    this.pendingNames.set(req.id, req.name)

    return this.waitCard(botId, {
      id: req.id,
      botId,
      kind: 'approval',
      title: req.title,
      command: req.command,
      detail: req.detail
    }, signal).then(value => value.t === 'approval' ? value.choice : 'deny')
  }

  private askText(botId: string, req: { id: string; kind: 'clarify' | 'secret'; title: string; question?: string; choices?: string[]; detail?: string }, signal: AbortSignal) {
    return this.waitCard(botId, {
      id: req.id,
      botId,
      kind: req.kind,
      title: req.title,
      question: req.question,
      choices: req.choices,
      detail: req.detail
    }, signal).then(value => value.t === 'text' ? value.text : null)
  }

  private waitCard(botId: string, card: PendingRequest, signal: AbortSignal) {
    this.requests.push(card)
    this.sink({ t: 'req', req: card })
    this.setStatus(botId, { state: 'working', label: card.kind === 'approval' ? 'Esperando tu permiso' : 'Esperando tu respuesta' })

    return new Promise<{ t: 'approval'; choice: PermissionChoice } | { t: 'text'; text: string | null }>(resolve => {
      let settled = false
      const finish = (value: { t: 'approval'; choice: PermissionChoice } | { t: 'text'; text: string | null }) => {
        if (settled) return

        settled = true
        this.pending.delete(card.id)
        this.pendingNames.delete(card.id)
        const at = this.requests.findIndex(item => item.id === card.id)

        if (at !== -1) this.requests.splice(at, 1)

        this.sink({ t: 'req.done', id: card.id })
        resolve(value)
      }
      const cancel = () => finish(card.kind === 'approval' ? { t: 'approval', choice: 'deny' } : { t: 'text', text: null })

      this.pending.set(card.id, finish)

      if (signal.aborted) cancel()
      else signal.addEventListener('abort', cancel, { once: true })
    })
  }

  private answer(id: string, value: { t: 'approval'; choice: PermissionChoice } | { t: 'text'; text: string | null }) {
    this.pending.get(id)?.(value)
  }

  private dropPending() {
    for (const [id, resolve] of [...this.pending]) {
      const card = this.requests.find(item => item.id === id)

      resolve(card?.kind === 'clarify' || card?.kind === 'secret' ? { t: 'text', text: null } : { t: 'approval', choice: 'deny' })
    }

    this.pending.clear()
    this.pendingNames.clear()
    this.requests.splice(0)
  }

  /** Si la respuesta nombra un archivo de esta carpeta, se enseña sin salir de ella. */
  private attachBotFiles(botId: string, msg: ChatMessage) {
    if (!msg.text) return

    const found = findBotFiles(msg.text)

    if (!found.paths.length) return

    const attachments: Attachment[] = []

    for (const path of found.paths) {
      const url = insideUrl(this.opts.dataDir, path)

      if (!url) continue

      let size = 0

      try { size = statSync(path).size } catch { size = 0 }

      const name = path.split(/[\\/]/).pop() || 'archivo'

      attachments.push({ id: randomUUID(), name, kind: /\.(png|jpe?g|gif|webp)$/i.test(name) ? 'image' : 'file', size, url })
    }

    let text = msg.text

    for (const path of found.paths) text = text.split(`MEDIA:${path}`).join('').split(path).join('')

    msg.text = text.replace(/\n{3,}/g, '\n\n').trim() || 'Aquí lo tienes.'

    if (!attachments.length) {
      this.emitMsg(botId, msg)

      return
    }

    msg.attachments = [...(msg.attachments ?? []), ...attachments]
    this.emitMsg(botId, msg)
  }

  private redo(botId: string, edit?: { id: string; text: string }) {
    if (!this.bot(botId) || this.busy(botId)) {
      if (this.busy(botId)) this.toast('El bot está trabajando. Espera a que termine o páralo antes.', true)

      return
    }

    const list = this.data.messages[botId] ?? []
    const at = list.findLastIndex(m => m.role === 'user')
    const last = at >= 0 ? list[at] : undefined

    if (!last?.text.trim()) return

    if (edit) {
      const text = edit.text.trim()

      if (last.id !== edit.id || !text || text === last.text) return

      const next = { ...last, text }

      this.data.messages[botId] = [...list.slice(0, at), next]
      this.sink({ t: 'msgs', botId, messages: this.data.messages[botId]! })
      this.save()
      void this.send(botId, `Corrijo mi mensaje anterior. Ignora la respuesta que diste y responde solo a esto:\n\n${text}`, undefined, false)

      return
    }

    this.notice(botId, 'Pediste otra respuesta.')
    void this.send(botId, `Responde otra vez a mi último mensaje, con otro enfoque. El mensaje era:\n\n${last.text}`, undefined, false)
  }

  private newChat(botId: string) {
    if (!this.bot(botId) || this.busy(botId)) {
      if (this.busy(botId)) this.toast('El bot está trabajando. Espera a que termine o páralo antes.', true)

      return
    }

    const messages = this.data.messages[botId] ?? []

    if (!messages.some(m => m.role !== 'notice')) {
      this.toast('Esta conversación ya está vacía.')

      return
    }

    this.shelve(botId)
    this.sink({ t: 'msgs', botId, messages: [] })
    this.notice(botId, 'Empezaste una conversación nueva. La anterior está en el historial.')
    this.sink({ t: 'history', history: this.history() })
  }

  private shelve(botId: string) {
    const messages = this.data.messages[botId] ?? []
    const first = messages.find(m => m.role === 'user' && m.text.trim())?.text.trim().replace(/\s+/g, ' ') ?? ''
    const chat: ArchivedChat = {
      id: randomUUID(),
      botId,
      engineId: this.data.engineId,
      title: first ? (first.length > 60 ? `${first.slice(0, 58)}…` : first) : 'Conversación sin título',
      ts: Date.now(),
      sessionId: this.data.sessions[this.sessionKey(botId)],
      messages
    }

    this.data.archive.push(chat)

    if (this.data.archive.length > 300) this.data.archive = this.data.archive.slice(-300)

    delete this.data.sessions[this.sessionKey(botId)]
    this.data.messages[botId] = []
    this.save()
  }

  private openChat(id: string) {
    const chat = this.data.archive.find(item => item.id === id)

    if (!chat) return

    this.sink({
      t: 'chat',
      chat: {
        id: chat.id,
        botId: chat.botId,
        title: chat.title,
        ts: chat.ts,
        count: chat.messages.filter(m => m.role !== 'notice').length,
        messages: chat.messages
      }
    })
  }

  private restoreChat(id: string) {
    const chat = this.data.archive.find(item => item.id === id)

    if (!chat || !this.bot(chat.botId) || this.busy(chat.botId)) return

    this.shelve(chat.botId)
    this.data.archive = this.data.archive.filter(item => item.id !== id)
    this.data.messages[chat.botId] = chat.messages

    if (chat.sessionId) this.data.sessions[`${chat.engineId}:${chat.botId}`] = chat.sessionId

    if (chat.engineId !== this.data.engineId) {
      this.data.engineId = chat.engineId
      void this.refresh()
    }

    this.save()
    this.sink({ t: 'msgs', botId: chat.botId, messages: chat.messages })
    this.notice(chat.botId, 'Recuperaste esta conversación del historial.')
    this.sink({ t: 'history', history: this.history() })
  }

  private renameChat(id: string, title: string) {
    const chat = this.data.archive.find(item => item.id === id)
    const next = title.trim().slice(0, 80)

    if (!chat || !next) return

    chat.title = next
    this.save()
    this.sink({ t: 'history', history: this.history() })
  }

  private deleteChat(id: string) {
    this.data.archive = this.data.archive.filter(item => item.id !== id)
    this.save()
    this.sink({ t: 'history', history: this.history() })
  }

  private saveUser(cmd: Extract<ClientCommand, { t: 'user.save' }>) {
    if (cmd.id && cmd.id !== this.data.user.id) {
      this.toast('En el escritorio solo está tu cuenta, en este Mac.', true)

      return
    }

    const name = String(cmd.name ?? this.data.user.name).trim().slice(0, 40)

    if (name.length < 1) {
      this.toast('Hace falta un nombre.', true)

      return
    }

    this.data.user = {
      ...this.data.user,
      name,
      username: String(cmd.username || this.data.user.username || 'dani').replace(/\s/g, '').slice(0, 32) || 'dani',
      avatar: cmd.avatar === null ? undefined : (cmd.avatar || this.data.user.avatar)
    }
    this.save()
    this.sink({ t: 'users', users: [this.data.user] })
    this.toast('Cambios guardados.')
  }

  private saveBot(cmd: Extract<ClientCommand, { t: 'bot.save' }>) {
    const name = cmd.name.trim().slice(0, 40)

    if (!name) {
      this.toast('El bot necesita un nombre.', true)

      return
    }

    const role = cmd.role.trim().slice(0, 80)
    const persona = cmd.persona?.trim().slice(0, 2000)
    const existing = cmd.id ? this.bot(cmd.id) : undefined

    if (cmd.id && !existing) {
      this.toast('Ese bot ya no existe.', true)

      return
    }

    if (existing) {
      existing.name = name
      existing.role = role
      existing.color = cmd.color
      existing.persona = persona
    } else {
      const base = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'bot'
      let id = base
      let n = 2

      while (this.bot(id)) id = `${base}-${n++}`

      this.data.bots.push({ id, name, role, color: cmd.color, persona })
      this.data.messages[id] = []
    }

    this.save()
    this.sink({ t: 'bots', bots: this.data.bots })
    this.toast(existing ? 'Cambios guardados.' : `${name} ya está en el equipo.`)
  }

  private deleteBot(id: string) {
    if (this.data.bots.length < 2) {
      this.toast('Tiene que quedar al menos un bot.', true)

      return
    }

    if (!this.bot(id)) return

    this.data.bots = this.data.bots.filter(bot => bot.id !== id)
    delete this.data.messages[id]
    this.data.archive = this.data.archive.filter(chat => chat.botId !== id)
    this.save()
    this.sink({ t: 'bots', bots: this.data.bots })
    this.sink({ t: 'history', history: this.history() })
    this.toast('Bot borrado.')
  }

  private sendModel() {
    const id = this.data.engineId
    const ready = !!this.statuses.get(id)?.ready

    this.sink({
      t: 'model',
      info: {
        provider: id,
        model: ready ? this.opts.engines[id].label : 'sin sesión',
        providers: [{
          slug: id,
          name: this.opts.engines[id].label,
          connected: ready,
          keyBased: false,
          models: ready ? ['el de este motor'] : []
        }]
      }
    })
  }
}
