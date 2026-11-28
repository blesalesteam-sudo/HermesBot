import type { EngineId } from '../../../web/shared/protocol.ts'

export interface EngineStatus {
  id: EngineId
  label: string
  /** Se puede enviar un mensaje. */
  ready: boolean
  /** Texto en español para el chat y Ajustes. */
  detail: string
  apiKeyWarning?: string
}

export interface ToolStart {
  id: string
  name: string
  label: string
  detail?: string
}

/** Lo que el motor va contando mientras responde. */
export interface TurnHooks {
  onSession(id: string): void
  onText(delta: string): void
  onToolStart(tool: ToolStart): void
  onToolEnd(tool: { id: string; status: 'done' | 'error' }): void
  /** Permiso para una herramienta. session = permitirla el resto de la conversación. */
  onPermission?(req: { id: string; title: string; command?: string; detail?: string }): Promise<'allow' | 'deny' | 'session'>
}

export interface TurnInput {
  botId: string
  botName: string
  /** Instrucciones del bot, en español. */
  persona?: string
  text: string
  /** Rutas ya guardadas en el Mac (fotos y archivos). */
  files?: { name: string; path: string }[]
  /** Conversación de Claude o de Hermes que hay que retomar. Vacío = una nueva. */
  sessionId?: string
  cwd: string
  signal: AbortSignal
}

export interface TurnResult {
  sessionId?: string
  aborted?: boolean
}

export interface Engine {
  id: EngineId
  label: string
  /** Frase corta para la lista de Ajustes. */
  blurb: string
  check(): Promise<EngineStatus>
  run(input: TurnInput, hooks: TurnHooks): Promise<TurnResult>
}
