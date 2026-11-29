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

export type PermissionChoice = 'allow' | 'deny' | 'session' | 'always'

/** Lo que el motor va contando mientras responde. */
export interface TurnHooks {
  onSession(id: string): void
  onText(delta: string): void
  onToolStart(tool: ToolStart): void
  onToolEnd(tool: { id: string; status: 'done' | 'error' }): void
  /**
   * Permiso para una herramienta.
   * allow = solo esta vez. session = esta conversación de este bot.
   * always = este Mac, y queda guardado. deny = no.
   */
  onPermission?(req: { id: string; name: string; title: string; command?: string; detail?: string }): Promise<PermissionChoice>
  /** La respuesta escrita, o null si se omitió. */
  onClarify?(req: { id: string; question: string; choices?: string[] }): Promise<string | null>
  /** El dato privado, o null si se canceló. No se guarda en el hilo. */
  onSecret?(req: { id: string; title: string; detail?: string }): Promise<string | null>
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
  /** Herramientas ya permitidas para siempre en este Mac. */
  alwaysAllow?: string[]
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
