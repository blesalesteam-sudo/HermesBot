import { execFile } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'

import { HERMES_HELP, HERMES_NEEDS_TOKEN } from './copy.ts'
import { desktopPath, findBinary, hermesExtraPaths } from './find-cli.ts'
import { toolLabel } from './tool-label.ts'
import type { Engine, PermissionChoice, TurnHooks, TurnInput, TurnResult } from './types.ts'

// El tipo real vive en hermes-link; aquí solo hace falta esta forma.
interface HermesEvent {
  type: string
  session_id?: string
  payload?: Record<string, unknown>
}

interface HermesServerRequest {
  method: string
  params: Record<string, unknown>
  respond: (result: Record<string, unknown>) => void
  fail: (code: number, message: string) => void
}

interface HermesSocket {
  request(method: string, params: Record<string, unknown>): Promise<unknown>
  onEvent(cb: (ev: HermesEvent) => void): () => void
  onRequest?(cb: (req: HermesServerRequest) => boolean): () => void
  close(): void
}

interface HermesAttach {
  url: string
  protocols: string[]
  profile_id?: string
  instance_id?: string
}

type OpenSocket = (attach: HermesAttach) => Promise<HermesSocket>

export interface HermesDeps {
  env?: NodeJS.ProcessEnv
  find?: (env: NodeJS.ProcessEnv) => string | null
  open?: OpenSocket
  attach?: (bin: string, env: NodeJS.ProcessEnv) => Promise<HermesAttach>
}

function loadLink(): OpenSocket {
  const require = createRequire(import.meta.url)
  const bundled = join(dirname(fileURLToPath(import.meta.url)), 'hermes-link.cjs')
  const mod = require(bundled) as { openHermesSocket: OpenSocket }

  return mod.openHermesSocket
}

function attachWithCli(bin: string, env: NodeJS.ProcessEnv): Promise<HermesAttach> {
  return new Promise((resolve, reject) => {
    execFile(bin, ['gateway', 'attach', '--json'], {
      timeout: 30_000,
      maxBuffer: 1_000_000,
      env: { ...env, PATH: desktopPath(env), NO_COLOR: '1' }
    }, (error, stdout, stderr) => {
      if (error) {
        const tail = `${stderr || ''}\n${stdout || ''}`.trim().split('\n').pop()

        reject(new Error(tail || 'hermes gateway attach no respondió.'))

        return
      }

      try {
        const line = stdout.trim().split('\n').filter(Boolean).pop() ?? ''
        const grant = JSON.parse(line) as HermesAttach

        if (!grant.url || !Array.isArray(grant.protocols)) throw new Error('sin ticket')

        resolve(grant)
      } catch {
        reject(new Error('Hermes no devolvió un ticket de conexión.'))
      }
    })
  })
}

function bridgeAttach(env: NodeJS.ProcessEnv): HermesAttach | null {
  const url = env.HERMES_CORE_URL?.trim()
  const token = env.HERMES_INTERNAL_TOKEN?.trim()

  if (!url) return null

  if (!token) return null

  return {
    url,
    protocols: ['hermes-gateway-v1', `hermesbot-token.${token}`],
    profile_id: 'default',
    instance_id: 'hermes-core'
  }
}

/**
 * Motor con el que arranca la ventana: el Hermes de la web (protocolo hermes-gateway-v1).
 * Si en el Mac no está, se queda seleccionable y explica cómo arrancarlo.
 * No sustituye a la web.
 */
export function createHermesEngine(deps: HermesDeps = {}): Engine {
  const env = deps.env ?? process.env
  const find = deps.find ?? (e => findBinary('hermes', hermesExtraPaths(), e))
  const attach = deps.attach ?? attachWithCli
  let open = deps.open
  let socket: Promise<HermesSocket> | null = null

  const opener = () => {
    if (!open) open = loadLink()

    return open
  }

  const connect = async (): Promise<HermesSocket> => {
    const bridged = bridgeAttach(env)

    if (env.HERMES_CORE_URL?.trim() && !bridged) throw new Error(HERMES_NEEDS_TOKEN)

    const grant = bridged ?? await (async () => {
      const bin = find(env)

      if (!bin) throw new Error(HERMES_HELP)

      return attach(bin, env)
    })()

    return opener()(grant)
  }

  const live = () => {
    if (!socket) {
      socket = connect().catch(error => {
        socket = null
        throw error
      })
    }

    return socket
  }

  return {
    id: 'hermes',
    label: 'Hermes',
    blurb: 'El motor con el que arranca, el mismo que la web: Hermes y la suscripción de OpenAI.',
    async check() {
      const url = env.HERMES_CORE_URL?.trim()
      const token = env.HERMES_INTERNAL_TOKEN?.trim()

      if (url && !token) {
        return { id: 'hermes', label: 'Hermes', ready: false, detail: HERMES_NEEDS_TOKEN }
      }

      if (url && token) {
        return {
          id: 'hermes',
          label: 'Hermes',
          ready: true,
          detail: 'Hermes por HERMES_CORE_URL. La conexión de verdad se comprueba al escribir el primer mensaje.'
        }
      }

      const bin = find(env)

      if (bin) {
        return {
          id: 'hermes',
          label: 'Hermes',
          ready: true,
          detail: `Hermes está en este Mac (${bin}). Al escribir se usa \`hermes gateway attach\`.`
        }
      }

      return { id: 'hermes', label: 'Hermes', ready: false, detail: HERMES_HELP }
    },
    async run(input, hooks): Promise<TurnResult> {
      const sock = await live()
      let sid = input.sessionId

      if (sid) {
        const resumed = await sock.request('session.resume', { session_id: sid }).then(() => true).catch(() => false)

        if (!resumed) sid = undefined
      }

      if (!sid) {
        const created = await sock.request('session.create', { title: `hermesBot · ${input.botName}` }) as { session_id?: string }

        sid = String(created?.session_id ?? '')

        if (!sid) throw new Error('Hermes no abrió la conversación.')
      }

      hooks.onSession(sid)
      const stopRequests = sock.onRequest?.(req => handleServerRequest(req, input, hooks)) ?? (() => undefined)
      const turn = waitTurn(sock, sid, input, hooks, stopRequests)

      const persona = input.persona?.trim()
        ? `[Contexto: eres ${input.botName}. ${input.persona} Respondes en español.]\n\n`
        : ''
      const files = (input.files ?? []).map(f => `${f.path} (${f.name})`).join('\n')
      const body = [input.text, files ? `Archivos en este Mac:\n${files}` : ''].filter(Boolean).join('\n\n')

      try {
        await sock.request('prompt.submit', {
          session_id: sid,
          text: body,
          api_text: `${persona}[Mensaje de Dani]\n${body}`,
          submission_id: randomUUID(),
          queued: true
        })
        await turn.done
      } catch (error) {
        turn.stop()
        throw error
      } finally {
        stopRequests()
      }

      return { sessionId: sid, aborted: input.signal.aborted }
    }
  }
}

function hermesChoice(choice: PermissionChoice): 'once' | 'session' | 'always' | 'deny' {
  if (choice === 'allow') return 'once'
  if (choice === 'session' || choice === 'always' || choice === 'deny') return choice

  return 'deny'
}

async function answerEvent(sock: HermesSocket, ev: HermesEvent, input: TurnInput, hooks: TurnHooks) {
  const payload = ev.payload ?? {}
  const control = {
    session_id: String(ev.session_id ?? payload.session_id ?? ''),
    prompt_id: String(payload.prompt_id ?? ''),
    execution_generation: Number(payload.execution_generation ?? 0)
  }

  if (ev.type === 'approval.request') {
    const name = String(payload.tool_name ?? payload.command ?? 'hermes')
    const choice = hooks.onPermission
      ? await hooks.onPermission({
        id: control.prompt_id || name,
        name,
        title: 'Hermes pide permiso para continuar',
        command: payload.command ? String(payload.command) : undefined,
        detail: payload.description ? String(payload.description) : undefined
      })
      : 'deny'

    await sock.request('approval.respond', { ...control, choice: hermesChoice(choice) }).catch(() => undefined)

    return
  }

  const question = String(payload.question ?? (Array.isArray(payload.questions) ? (payload.questions[0] as { question?: string } | undefined)?.question : '') ?? 'Hermes tiene una duda')
  const choices = Array.isArray(payload.choices) ? payload.choices.map(String) : undefined
  const answer = hooks.onClarify
    ? await hooks.onClarify({ id: control.prompt_id || 'pregunta', question, choices })
    : null

  await sock.request('clarify.respond', { ...control, answer: answer ?? '' }).catch(() => undefined)
}

function handleServerRequest(req: HermesServerRequest, input: TurnInput, hooks: TurnHooks): boolean {
  if (req.method !== 'approval' && req.method !== 'clarify' && req.method !== 'secret' && req.method !== 'sudo') return false

  void (async () => {
    try {
      if (req.method === 'approval') {
        const name = String(req.params.tool_name ?? req.params.command ?? 'hermes')
        const choice = hooks.onPermission
          ? await hooks.onPermission({
            id: String(req.params.request_id ?? name),
            name,
            title: 'Hermes pide permiso para continuar',
            command: req.params.command ? String(req.params.command) : undefined,
            detail: req.params.description ? String(req.params.description) : undefined
          })
          : 'deny'

        req.respond({ choice: hermesChoice(choice) })

        return
      }

      if (req.method === 'clarify') {
        const questions = Array.isArray(req.params.questions) ? req.params.questions as { qid?: string; question?: string; choices?: string[] }[] : []
        const first = questions[0]
        const answer = hooks.onClarify
          ? await hooks.onClarify({
            id: String(first?.qid ?? 'pregunta'),
            question: String(first?.question ?? 'Hermes tiene una duda'),
            choices: first?.choices
          })
          : null
        const answers: Record<string, string | null> = {}

        for (const question of questions) answers[String(question.qid ?? 'q')] = answer

        req.respond({ answers, outcome: answer == null ? 'cancelled' : 'submitted' })

        return
      }

      const secret = hooks.onSecret
        ? await hooks.onSecret({
          id: String(req.params.env_var ?? req.method),
          title: String(req.params.prompt ?? req.params.command ?? 'Hermes pide un dato privado'),
          detail: req.params.env_var ? String(req.params.env_var) : undefined
        })
        : null

      req.respond({ value: secret ?? '' })
    } catch {
      req.fail(-32603, 'hermesbot no pudo enseñar la pregunta')
    }
  })()

  return true
}

function waitTurn(sock: HermesSocket, sid: string, input: TurnInput, hooks: TurnHooks, stopRequests: () => void): { done: Promise<void>; stop: () => void } {
  let stop: () => void = () => undefined
  const done = new Promise<void>((resolve, reject) => {
    let settled = false
    const finish = (error?: Error) => {
      if (settled) return

      settled = true
      off()
      input.signal.removeEventListener('abort', onAbort)

      if (error && !input.signal.aborted) reject(error)
      else resolve()
    }
    const onAbort = () => {
      void sock.request('session.interrupt', { session_id: sid }).catch(() => undefined)
      finish()
    }
    let gotText = false
    const off = sock.onEvent(ev => {
      if (ev.session_id && ev.session_id !== sid) return

      const payload = ev.payload ?? {}

      if (ev.type === 'message.delta') {
        const text = String(payload.text ?? '')

        if (text) {
          gotText = true
          hooks.onText(text)
        }
      } else if (ev.type === 'tool.start') {
        const name = String(payload.name ?? payload.tool_name ?? 'herramienta')

        hooks.onToolStart({
          id: String(payload.tool_id ?? payload.tool_call_id ?? name),
          name,
          label: toolLabel(name),
          detail: payload.context ? String(payload.context).slice(0, 160) : undefined
        })
      } else if (ev.type === 'tool.complete') {
        hooks.onToolEnd({
          id: String(payload.tool_id ?? payload.tool_call_id ?? ''),
          status: payload.error || payload.is_error ? 'error' : 'done'
        })
      } else if (ev.type === 'message.complete') {
        const outcome = String(payload.outcome ?? 'completed')
        const failed = !['completed', 'complete', 'interrupted', 'cancelled'].includes(outcome)

        if (!failed && !gotText && typeof payload.text === 'string' && payload.text) hooks.onText(payload.text)

        finish(failed ? new Error(`Hermes no pudo terminar (${String(payload.error ?? outcome).slice(0, 200)}).`) : undefined)
      } else if (ev.type === 'approval.request' || ev.type === 'clarify.request') {
        void answerEvent(sock, ev, input, hooks)
      } else if (ev.type === 'error') {
        finish(new Error(`Hermes avisó de un error: ${String(payload.message ?? payload.error ?? 'desconocido').slice(0, 300)}`))
      }
    })

    stop = () => {
      stopRequests()
      finish()
    }

    if (input.signal.aborted) onAbort()
    else input.signal.addEventListener('abort', onAbort, { once: true })
  })

  return { done, stop: () => stop() }
}
