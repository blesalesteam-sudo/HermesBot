import { execFile } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'

import { HERMES_HELP, HERMES_NEEDS_TOKEN } from './copy.ts'
import { desktopPath, findBinary, hermesExtraPaths } from './find-cli.ts'
import { toolLabel } from './tool-label.ts'
import type { Engine, TurnHooks, TurnInput, TurnResult } from './types.ts'

// El tipo real vive en hermes-link; aquí solo hace falta esta forma.
interface HermesEvent {
  type: string
  session_id?: string
  payload?: Record<string, unknown>
}

interface HermesSocket {
  request(method: string, params: Record<string, unknown>): Promise<unknown>
  onEvent(cb: (ev: HermesEvent) => void): () => void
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
 * Segundo motor: el Hermes que ya usa la web (protocolo hermes-gateway-v1).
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
    blurb: 'El motor de la web. Solo si Hermes está en marcha en este Mac.',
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

      const turn = waitTurn(sock, sid, input, hooks)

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
      } catch (error) {
        turn.stop()
        throw error
      }

      await turn.done

      return { sessionId: sid, aborted: input.signal.aborted }
    }
  }
}

function waitTurn(sock: HermesSocket, sid: string, input: TurnInput, hooks: TurnHooks): { done: Promise<void>; stop: () => void } {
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
      } else if (ev.type === 'error') {
        finish(new Error(`Hermes avisó de un error: ${String(payload.message ?? payload.error ?? 'desconocido').slice(0, 300)}`))
      }
    })

    stop = () => finish()

    if (input.signal.aborted) onAbort()
    else input.signal.addEventListener('abort', onAbort, { once: true })
  })

  return { done, stop: () => stop() }
}
