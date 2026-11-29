import { mkdtempSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { DesktopHost } from './host.ts'
import { createEngines } from './engines/index.ts'
import { createHermesEngine } from './engines/hermes.ts'
import { parseCommand } from './ipc.ts'
import { shouldNotify } from './notify.ts'
import { publishInside, resolveInside } from './safe-files.ts'
import type { Engine, TurnHooks } from './engines/types.ts'
import type { ServerEvent } from '../../web/shared/protocol.ts'

const quiet = (): TurnHooks => ({ onSession() {}, onText() {}, onToolStart() {}, onToolEnd() {} })

function askingEngine(run: Engine['run']): Engine {
  return {
    id: 'simulado',
    label: 'Simulado',
    blurb: 'prueba',
    async check() { return { id: 'simulado', label: 'Simulado', ready: true, detail: 'ok' } },
    run
  }
}

describe('permisos, preguntas y archivos', () => {
  it('guarda siempre, limita la sesión, y no tira la respuesta ni el secreto al hilo', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'hb-parity-'))
    let phase: 'ask' | 'remember' = 'ask'
    let clarify = ''
    let secret = ''
    const engine = askingEngine(async (input, hooks) => {
      if (phase === 'remember') {
        hooks.onText(input.alwaysAllow?.includes('Bash') ? 'recordado' : 'olvidado')

        return {}
      }

      const choice = await hooks.onPermission?.({ id: 'p1', name: 'Bash', title: 'Ejecutó un comando', command: 'ls' })
      clarify = (await hooks.onClarify?.({ id: 'c1', question: '¿Color?' })) ?? ''
      secret = (await hooks.onSecret?.({ id: 's1', title: 'Contraseña' })) ?? ''
      hooks.onText(`${choice}|${clarify}`)

      return {}
    })
    const host = new DesktopHost({ dataDir: dir, cwd: dir, engines: { ...createEngines({ simulatedChunkMs: 1, claude: { env: {}, find: () => null }, hermes: { env: {}, find: () => null } }), simulado: engine }, engineId: 'simulado' })
    const events: ServerEvent[] = []

    host.setSink(ev => events.push(ev))
    await host.init()

    const turn = host.handle({ t: 'send', botId: 'hermes', text: 'hazlo' })
    const wait = async (ok: () => boolean) => {
      const start = Date.now()

      while (!ok()) {
        if (Date.now() - start > 2000) throw new Error('se agotó la espera')
        await new Promise(r => setTimeout(r, 10))
      }
    }

    await wait(() => host.snapshot().requests.some(req => req.kind === 'approval'))
    host.handle({ t: 'approve', reqId: 'p1', choice: 'deny' })
    await wait(() => host.snapshot().requests.some(req => req.kind === 'clarify'))
    host.handle({ t: 'clarify', reqId: 'c1', answer: 'azul' })
    await wait(() => host.snapshot().requests.some(req => req.kind === 'secret'))
    host.handle({ t: 'secret', reqId: 's1', value: 'clave-privada' })
    await wait(() => (host.snapshot().messages.hermes ?? []).some(m => m.role === 'assistant' && !m.streaming))

    const text = (host.snapshot().messages.hermes ?? []).map(m => m.text).join('\n')

    assert.match(text, /deny\|azul/)
    assert.equal(clarify, 'azul')
    assert.equal(secret, 'clave-privada')
    assert.equal(text.includes('clave-privada'), false)
    void turn

    phase = 'ask'
    const again = host.handle({ t: 'send', botId: 'setter', text: 'otra' })

    await wait(() => host.snapshot().requests.some(req => req.id === 'p1' && req.botId === 'setter'))
    host.handle({ t: 'approve', reqId: 'p1', choice: 'always' })
    await wait(() => host.snapshot().requests.some(req => req.kind === 'clarify' && req.botId === 'setter'))
    host.handle({ t: 'clarify', reqId: 'c1', answer: 'rojo' })
    await wait(() => host.snapshot().requests.some(req => req.kind === 'secret' && req.botId === 'setter'))
    host.handle({ t: 'secret', reqId: 's1', value: null })
    await wait(() => (host.snapshot().messages.setter ?? []).some(m => m.text.includes('always')))
    void again

    phase = 'remember'
    host.handle({ t: 'send', botId: 'hermes', text: 'sigue' })
    await wait(() => (host.snapshot().messages.hermes ?? []).some(m => m.text.includes('recordado')))
    assert.deepEqual(host.snapshot().requests, [])
  })

  it('guarda la miniatura y no abre un archivo fuera de la carpeta', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'hb-files-'))
    const outside = mkdtempSync(join(tmpdir(), 'hb-out-'))
    const secret = join(outside, 'secreto.txt')

    writeFileSync(secret, 'no')
    writeFileSync(join(dir, 'nota.txt'), 'si')
    mkdirSync(join(dir, 'adjuntos'), { recursive: true })

    const engine = askingEngine(async (_input, hooks) => {
      hooks.onText(`MEDIA:${join(dir, 'nota.txt')} MEDIA:${secret}`)

      return {}
    })
    const host = new DesktopHost({
      dataDir: dir,
      cwd: dir,
      engines: { ...createEngines({ simulatedChunkMs: 1, claude: { env: {}, find: () => null }, hermes: { env: {}, find: () => null } }), simulado: engine },
      engineId: 'simulado'
    })

    host.setSink(() => undefined)
    await host.init()
    host.handle({
      t: 'send',
      botId: 'hermes',
      text: 'foto',
      uploads: [{ name: 'foto.png', type: 'image/png', size: 4, data: 'data:image/png;base64,AAAA', preview: 'data:image/jpeg;base64,mini' }]
    })

    const start = Date.now()

    while (!(host.snapshot().messages.hermes ?? []).some(m => m.role === 'assistant' && !m.streaming && (m.attachments?.length ?? 0) > 0)) {
      if (Date.now() - start > 2000) throw new Error('el archivo del bot no llegó')
      await new Promise(r => setTimeout(r, 10))
    }

    const messages = host.snapshot().messages.hermes ?? []
    const mine = messages.find(m => m.role === 'user')
    const reply = messages.find(m => m.role === 'assistant')

    assert.equal(mine?.attachments?.[0]?.preview, 'data:image/jpeg;base64,mini')
    assert.match(mine?.attachments?.[0]?.url ?? '', /^hermesbot:\/\/local\/adjuntos\//)
    assert.equal(reply?.attachments?.length, 1)
    assert.match(decodeURIComponent(reply?.attachments?.[0]?.url ?? ''), /nota\.txt/)
    assert.equal(reply?.text.includes(secret), false)
    assert.equal(resolveInside(dir, reply?.attachments?.[0]?.url?.replace('hermesbot://local', '') ?? ''), resolveInside(dir, new URL(reply!.attachments![0]!.url!).pathname))
    assert.equal(resolveInside(dir, '/../secreto.txt'), null)
    assert.equal(publishInside(dir, secret), null)

    try { symlinkSync(secret, join(dir, 'enlace')) } catch { /* el sistema no deja enlaces */ }

    if (resolveInside(dir, '/enlace')) assert.equal(resolveInside(dir, '/enlace'), null)
  })

  it('ignora una orden que no existe y no crea rutinas', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'hb-ignore-'))
    const host = new DesktopHost({ dataDir: dir, cwd: dir, engines: createEngines({ simulatedChunkMs: 1, claude: { env: {}, find: () => null }, hermes: { env: {}, find: () => null } }), engineId: 'hermes' })
    const events: ServerEvent[] = []

    host.setSink(ev => events.push(ev))
    await host.init()
    assert.equal(parseCommand({ t: 'borrar-el-disco' }), null)
    host.handle({ t: 'routine', id: 'x', action: 'remove' })
    assert.deepEqual(host.snapshot().routines ?? [], [])
    assert.equal(events.some(ev => ev.t === 'toast'), true)
    assert.equal(host.snapshot().engine?.id, 'hermes')
  })
})

describe('Hermes pide permiso y escribe en trozos', () => {
  it('contesta la aprobación y no se queda colgado', async () => {
    const calls: { method: string; params: Record<string, unknown> }[] = []
    const listeners = new Set<(ev: { type: string; session_id?: string; payload?: Record<string, unknown> }) => void>()
    let onReq: ((req: { method: string; params: Record<string, unknown>; respond: (result: Record<string, unknown>) => void; fail: (code: number, message: string) => void }) => boolean) | undefined
    const engine = createHermesEngine({
      env: {},
      find: () => '/usr/bin/hermes',
      attach: async () => ({ url: 'ws://127.0.0.1:9', protocols: ['hermes-gateway-v1'] }),
      open: async () => ({
        request: async (method, params) => {
          calls.push({ method, params })

          return method === 'session.create' ? { session_id: 's1' } : {}
        },
        onEvent(cb) {
          listeners.add(cb)

          return () => listeners.delete(cb)
        },
        onRequest(cb) {
          onReq = cb

          return () => { onReq = undefined }
        },
        close() {}
      })
    })
    let choice = ''
    const running = engine.run({
      botId: 'hermes', botName: 'Hermes', text: 'hola', cwd: '/tmp', signal: new AbortController().signal
    }, {
      ...quiet(),
      onText(delta) { choice += delta },
      onPermission: async () => 'allow',
      onClarify: async () => 'azul',
      onSecret: async () => 'dato-privado'
    })
    const start = Date.now()

    while (!calls.some(call => call.method === 'prompt.submit')) {
      if (Date.now() - start > 2000) throw new Error('Hermes no recibió el mensaje')
      await new Promise(r => setTimeout(r, 10))
    }

    for (const listener of listeners) {
      listener({ type: 'approval.request', session_id: 's1', payload: { prompt_id: 'p', execution_generation: 1, command: 'ls' } })
    }

    while (!calls.some(call => call.method === 'approval.respond')) {
      if (Date.now() - start > 2000) throw new Error('la aprobación se quedó colgada')
      await new Promise(r => setTimeout(r, 10))
    }

    for (const listener of listeners) {
      listener({ type: 'clarify.request', session_id: 's1', payload: { prompt_id: 'q', execution_generation: 2, question: '¿Color?' } })
    }

    while (!calls.some(call => call.method === 'clarify.respond')) {
      if (Date.now() - start > 2000) throw new Error('la pregunta se quedó colgada')
      await new Promise(r => setTimeout(r, 10))
    }

    let secret: Record<string, unknown> | undefined
    const asked = onReq?.({
      method: 'secret',
      params: { env_var: 'OPENAI', prompt: 'clave' },
      respond: result => { secret = result },
      fail: () => { throw new Error('el secreto no se contestó') }
    })

    while (!secret) {
      if (Date.now() - start > 2000) throw new Error('el dato privado se quedó colgado')
      await new Promise(r => setTimeout(r, 10))
    }

    for (const listener of listeners) {
      listener({ type: 'message.delta', session_id: 's1', payload: { text: 'listo' } })
      listener({ type: 'message.complete', session_id: 's1', payload: { outcome: 'completed' } })
    }

    await running
    assert.equal(calls.find(call => call.method === 'approval.respond')?.params.choice, 'once')
    assert.equal(calls.find(call => call.method === 'clarify.respond')?.params.answer, 'azul')
    assert.equal(asked, true)
    assert.equal(secret?.value, 'dato-privado')
    assert.equal(choice, 'listo')
  })
})

describe('avisos', () => {
  it('avisa solo si la ventana no está delante', () => {
    assert.equal(shouldNotify(true, true), false)
    assert.equal(shouldNotify(false, true), true)
    assert.equal(shouldNotify(true, false), true)
  })
})
