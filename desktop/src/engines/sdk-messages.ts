import { toolDetail, toolLabel } from './tool-label.ts'
import type { TurnHooks } from './types.ts'

export interface StreamAcc {
  sessionId?: string
  text: string
  /** Ya llegó texto en trozos: el mensaje completo no se vuelve a pintar. */
  sawPartial: boolean
  tools: Set<string>
}

export function emptyAcc(): StreamAcc {
  return { text: '', sawPartial: false, tools: new Set() }
}

function sessionOf(raw: Record<string, unknown>, acc: StreamAcc, hooks: TurnHooks) {
  const id = typeof raw.session_id === 'string' ? raw.session_id : undefined

  if (id && id !== acc.sessionId) {
    acc.sessionId = id
    hooks.onSession(id)
  }
}

function emitNewText(acc: StreamAcc, hooks: TurnHooks, next: string) {
  if (!next) return

  if (!acc.text) {
    acc.text = next
    hooks.onText(next)

    return
  }

  if (next.startsWith(acc.text)) {
    const extra = next.slice(acc.text.length)

    acc.text = next

    if (extra) hooks.onText(extra)

    return
  }

  if (acc.text.endsWith(next)) return

  acc.text += next
  hooks.onText(next)
}

function startTool(acc: StreamAcc, hooks: TurnHooks, id: string, name: string, input?: Record<string, unknown>) {
  if (!id || acc.tools.has(id)) return

  acc.tools.add(id)
  hooks.onToolStart({ id, name, label: toolLabel(name), detail: toolDetail(input) })
}

function blocksOf(message: unknown): Record<string, unknown>[] {
  if (!message || typeof message !== 'object') return []

  const content = (message as { content?: unknown }).content

  return Array.isArray(content) ? content.filter(b => b && typeof b === 'object') as Record<string, unknown>[] : []
}

/**
 * Traduce un mensaje del Agent SDK (o del JSON del CLI) a texto, herramientas
 * y sesión. Devuelve un error en español si el turno terminó mal.
 */
export function consumeSdkMessage(acc: StreamAcc, raw: unknown, hooks: TurnHooks): string | undefined {
  if (!raw || typeof raw !== 'object') return

  const msg = raw as Record<string, unknown>

  sessionOf(msg, acc, hooks)

  if (msg.type === 'stream_event') {
    const event = (msg.event ?? {}) as Record<string, unknown>
    const delta = (event.delta ?? {}) as Record<string, unknown>

    if (event.type === 'content_block_delta' && delta.type === 'text_delta' && typeof delta.text === 'string') {
      acc.sawPartial = true
      emitNewText(acc, hooks, delta.text)
    }

    if (event.type === 'content_block_start') {
      const block = (event.content_block ?? {}) as Record<string, unknown>

      if (block.type === 'tool_use' && typeof block.name === 'string') {
        startTool(acc, hooks, String(block.id ?? ''), block.name, block.input as Record<string, unknown> | undefined)
      }
    }

    return
  }

  if (msg.type === 'assistant') {
    if (typeof msg.error === 'string' && msg.error) {
      return spanishSdkError(msg.error)
    }

    const texts: string[] = []

    for (const block of blocksOf(msg.message)) {
      if (block.type === 'text' && typeof block.text === 'string') texts.push(block.text)

      if (block.type === 'tool_use' && typeof block.name === 'string') {
        startTool(acc, hooks, String(block.id ?? ''), block.name, block.input as Record<string, unknown> | undefined)
      }
    }

    if (!acc.sawPartial && texts.length) emitNewText(acc, hooks, texts.join(''))

    return
  }

  if (msg.type === 'user') {
    for (const block of blocksOf(msg.message)) {
      if (block.type !== 'tool_result') continue

      const id = String(block.tool_use_id ?? '')

      if (id) hooks.onToolEnd({ id, status: block.is_error ? 'error' : 'done' })
    }

    return
  }

  if (msg.type === 'result') {
    const failed = msg.is_error === true || (typeof msg.subtype === 'string' && msg.subtype !== 'success')

    if (!acc.text && typeof msg.result === 'string' && msg.result && !failed) {
      emitNewText(acc, hooks, msg.result)
    }

    if (failed) {
      const errors = Array.isArray(msg.errors) ? msg.errors.map(e => String(e)).join(' ') : ''

      return spanishSdkError(errors || String(msg.result ?? msg.subtype ?? 'error'))
    }
  }

  return
}

export function spanishSdkError(code: string): string {
  const text = code.toLowerCase()

  if (text.includes('not logged') || text.includes('authentication') || text.includes('unauthorized') || text.includes('401') || text === 'authentication_failed') {
    return 'Claude Code no tiene sesión. En la Terminal ejecuta: claude'
  }

  if (text.includes('rate_limit') || text.includes('rate limit')) {
    return 'La suscripción de Claude ha llegado al límite de uso por ahora. Prueba más tarde.'
  }

  return `Claude Code no pudo terminar (${code.slice(0, 280)}).`
}
