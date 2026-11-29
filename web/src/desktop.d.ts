import type { ClientCommand, ServerEvent, Snapshot } from '../shared/protocol'

/** Puente que el preload de Electron deja en la ventana. No existe en la web. */
declare global {
  interface Window {
    hermesDesktop?: {
      send(cmd: ClientCommand): void
      onEvent(handler: (ev: ServerEvent) => void): () => void
      snapshot(): Snapshot
      /** Vacío si esta ventana no está unida al servidor. */
      serverBase(): string
      serverConnect(input: { url: string; username: string; password: string }): Promise<{ ok: true } | { ok: false; error: string }>
      serverDisconnect(): Promise<void>
    }
  }
}

export {}
