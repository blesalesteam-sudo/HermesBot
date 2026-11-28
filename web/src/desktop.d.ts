import type { ClientCommand, ServerEvent, Snapshot } from '../shared/protocol'

/** Puente que el preload de Electron deja en la ventana. No existe en la web. */
declare global {
  interface Window {
    hermesDesktop?: {
      send(cmd: ClientCommand): void
      onEvent(handler: (ev: ServerEvent) => void): () => void
      snapshot(): Snapshot
    }
  }
}

export {}
