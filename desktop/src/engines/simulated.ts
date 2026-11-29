import type { Engine, TurnHooks, TurnInput, TurnResult } from './types.ts'

const aborted = () => Object.assign(new Error('aborted'), { name: 'AbortError' })

const sleep = (ms: number, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
  if (signal.aborted) {
    reject(aborted())

    return
  }

  const timer = setTimeout(() => {
    signal.removeEventListener('abort', onAbort)
    resolve()
  }, ms)
  const onAbort = () => {
    clearTimeout(timer)
    reject(aborted())
  }

  signal.addEventListener('abort', onAbort, { once: true })
})

/**
 * Respuestas de mentira, para probar la interfaz sin la sesión de Claude
 * (en esta máquina no está) y para que Dani vea el chat antes de instalar nada.
 */
export function createSimulatedEngine(chunkMs = 8): Engine {
  return {
    id: 'simulado',
    label: 'Simulado',
    blurb: 'Respuestas de prueba, sin gastar la suscripción. Solo para ver la interfaz.',
    async check() {
      return {
        id: 'simulado',
        label: 'Simulado',
        ready: true,
        detail: 'Motor de prueba. No llama a Claude ni a Hermes: sirve para ver el chat.'
      }
    },
    async run(input: TurnInput, hooks: TurnHooks): Promise<TurnResult> {
      const sessionId = input.sessionId || `sim-${input.botId}`

      hooks.onSession(sessionId)
      hooks.onToolStart({ id: 'sim-tool', name: 'Read', label: 'Leyó un archivo', detail: 'respuesta-simulada.txt' })

      try {
        await sleep(chunkMs, input.signal)
      } catch {
        return { sessionId, aborted: true }
      }

      hooks.onToolEnd({ id: 'sim-tool', status: 'done' })

      const reply = `Esto es una respuesta simulada, para probar la interfaz sin Claude. Dijiste: ${input.text.trim().slice(0, 180)}`
      const parts = reply.split(/(\s+)/)

      for (const part of parts) {
        if (!part) continue

        try {
          await sleep(chunkMs, input.signal)
        } catch {
          return { sessionId, aborted: true }
        }

        hooks.onText(part)
      }

      return { sessionId }
    }
  }
}
