import { execFile } from 'node:child_process'

import { API_KEY_WARNING, CLAUDE_INSTALL, CLAUDE_LOGIN, CLAUDE_UNKNOWN, apiKeyWarning } from './copy.ts'
import { claudeExtraPaths, desktopPath, findBinary } from './find-cli.ts'
import { consumeSdkMessage, emptyAcc, spanishSdkError } from './sdk-messages.ts'
import { AUTO_TOOLS, toolDetail, toolLabel } from './tool-label.ts'
import type { Engine, EngineStatus, TurnHooks, TurnInput, TurnResult } from './types.ts'

export type AuthState = 'in' | 'out' | 'unknown'

export type ClaudeQuery = (args: {
  prompt: string
  options: Record<string, unknown>
}) => AsyncIterable<unknown> | Promise<AsyncIterable<unknown>>

export interface ClaudeDeps {
  env?: NodeJS.ProcessEnv
  find?: (env: NodeJS.ProcessEnv) => string | null
  auth?: (bin: string, env: NodeJS.ProcessEnv) => Promise<AuthState>
  query?: ClaudeQuery
}

/** Qué dice `claude auth status`. */
export function interpretAuth(code: number, stdout: string, stderr: string): AuthState {
  const text = `${stdout}\n${stderr}`.toLowerCase()

  if (/unknown command|unrecognized|not a command|unknown option/.test(text)) return 'unknown'

  if (/not logged in|no (active )?session|login required|not authenticated|please run .{0,40}claude|invalid api key/.test(text)) {
    return 'out'
  }

  if (code !== 0) return 'out'

  if (/logged in|sign-in|signed in|subscription|oauth|claude pro|claude max|claude ultra/.test(text)) return 'in'

  return stdout.trim() ? 'in' : 'unknown'
}

function runAuth(bin: string, env: NodeJS.ProcessEnv): Promise<AuthState> {
  return new Promise(resolve => {
    execFile(bin, ['auth', 'status', '--text'], {
      timeout: 12_000,
      env: { ...env, PATH: desktopPath(env), NO_COLOR: '1' },
      maxBuffer: 256_000
    }, (error, stdout, stderr) => {
      const err = error as (NodeJS.ErrnoException & { status?: number }) | null

      if (err?.code === 'ETIMEDOUT') {
        resolve('unknown')

        return
      }

      const exit = typeof err?.status === 'number' ? err.status : typeof err?.code === 'number' ? err.code : err ? 1 : 0

      resolve(interpretAuth(exit, stdout ?? '', stderr ?? ''))
    })
  })
}

async function defaultQuery(args: { prompt: string; options: Record<string, unknown> }): Promise<AsyncIterable<unknown>> {
  const mod = await import('@anthropic-ai/claude-agent-sdk') as {
    query: (args: { prompt: string; options: Record<string, unknown> }) => AsyncIterable<unknown>
  }

  return mod.query(args)
}

function promptOf(input: TurnInput): string {
  const files = (input.files ?? []).map(f => `- ${f.path} (${f.name})`).join('\n')

  return files ? `${input.text}\n\nArchivos adjuntos en este Mac:\n${files}` : input.text
}

function systemOf(input: TurnInput): string {
  return [
    `Eres ${input.botName}, un bot de hermesBot, el asistente personal de Dani en su Mac.`,
    'Respondes en español, claro y directo.',
    input.persona?.trim() ?? ''
  ].filter(Boolean).join('\n')
}

function isAbort(error: unknown, signal: AbortSignal): boolean {
  if (signal.aborted) return true

  return error instanceof Error && (error.name === 'AbortError' || /abort/i.test(error.message))
}

/**
 * Motor alternativo. Usa el Agent SDK, que lanza el `claude` ya
 * instalado y con sesión (suscripción Pro/Max). No pide una API key.
 * Si `ANTHROPIC_API_KEY` está en el entorno, Claude la prefiere: solo avisamos.
 */
export function createClaudeEngine(deps: ClaudeDeps = {}): Engine {
  const env = deps.env ?? process.env
  const find = deps.find ?? (e => findBinary('claude', claudeExtraPaths(), e))
  const auth = deps.auth ?? runAuth
  const query = deps.query ?? ((args) => defaultQuery(args))
  // bot + conversación. Otra conversación u otro bot vuelven a preguntar.
  const sessionAllow = new Map<string, Set<string>>()

  return {
    id: 'claude-code',
    label: 'Claude Code',
    blurb: 'Alternativa: la suscripción de Claude Code de este Mac. No es el motor con el que arranca.',
    async check(): Promise<EngineStatus> {
      const warning = apiKeyWarning(env)
      const bin = find(env)

      if (!bin) {
        return { id: 'claude-code', label: 'Claude Code', ready: false, detail: CLAUDE_INSTALL, apiKeyWarning: warning }
      }

      const state = await auth(bin, env).catch(() => 'unknown' as const)
      const ready = state !== 'out'
      const detail = state === 'out' ? CLAUDE_LOGIN : state === 'unknown' ? CLAUDE_UNKNOWN : 'Usando la sesión de Claude Code de este Mac (tu suscripción).'

      return { id: 'claude-code', label: 'Claude Code', ready, detail, apiKeyWarning: warning }
    },
    async run(input: TurnInput, hooks: TurnHooks): Promise<TurnResult> {
      const bin = find(env)

      if (!bin) throw new Error(CLAUDE_INSTALL)

      const state = await auth(bin, env).catch(() => 'unknown' as const)

      if (state === 'out') throw new Error(CLAUDE_LOGIN)

      let sessionId = input.sessionId
      const allowKey = () => `${input.botId}\n${sessionId ?? ''}`
      const abort = new AbortController()
      const onAbort = () => abort.abort()

      if (input.signal.aborted) abort.abort()
      else input.signal.addEventListener('abort', onAbort, { once: true })

      const acc = emptyAcc()

      if (input.sessionId) {
        acc.sessionId = input.sessionId
        hooks.onSession(input.sessionId)
      }

      const rememberSession = (id: string) => {
        sessionId = id
      }
      const previousOnSession = hooks.onSession
      hooks.onSession = id => {
        rememberSession(id)
        previousOnSession(id)
      }

      try {
        const stream = await query({
          prompt: promptOf(input),
          options: {
            abortController: abort,
            resume: input.sessionId,
            persistSession: true,
            includePartialMessages: true,
            cwd: input.cwd,
            permissionMode: 'default',
            // Carga los MCP y ajustes que Dani ya tiene en ~/.claude.
            settingSources: ['user'],
            appendSystemPrompt: systemOf(input),
            pathToClaudeCodeExecutable: bin,
            env: { ...env, PATH: desktopPath(env) },
            canUseTool: async (toolName: string, toolInput: Record<string, unknown>, opts: { toolUseID?: string; signal?: AbortSignal }) => {
              const remembered = sessionAllow.get(allowKey())

              if (AUTO_TOOLS.has(toolName) || input.alwaysAllow?.includes(toolName) || remembered?.has(toolName)) {
                return { behavior: 'allow' as const, updatedInput: toolInput }
              }

              const decision = hooks.onPermission
                ? await hooks.onPermission({
                  id: opts?.toolUseID || `${toolName}-${Date.now()}`,
                  name: toolName,
                  title: toolLabel(toolName),
                  command: toolName === 'Bash' ? toolDetail(toolInput) : undefined,
                  detail: toolName === 'Bash' ? undefined : toolDetail(toolInput)
                })
                : 'deny'

              if (decision === 'deny') {
                return { behavior: 'deny' as const, message: 'Lo ha denegado en hermesBot.' }
              }

              if (decision === 'session') {
                const set = sessionAllow.get(allowKey()) ?? new Set<string>()

                set.add(toolName)
                sessionAllow.set(allowKey(), set)
              }

              if (decision === 'always') input.alwaysAllow = [...(input.alwaysAllow ?? []), toolName]

              return { behavior: 'allow' as const, updatedInput: toolInput }
            }
          }
        })

        for await (const message of stream) {
          if (abort.signal.aborted) return { sessionId: acc.sessionId, aborted: true }

          const failure = consumeSdkMessage(acc, message, hooks)

          if (failure) throw new Error(failure)
        }
      } catch (error) {
        if (isAbort(error, abort.signal)) return { sessionId: acc.sessionId, aborted: true }

        const message = error instanceof Error ? error.message : String(error)

        throw new Error(message.includes('claude') || message.startsWith('Claude') ? message : spanishSdkError(message))
      } finally {
        input.signal.removeEventListener('abort', onAbort)
      }

      return { sessionId: acc.sessionId, aborted: abort.signal.aborted }
    }
  }
}

export { API_KEY_WARNING }
