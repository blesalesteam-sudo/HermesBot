import type { ClientCommand, ServerEvent } from '../../shared/protocol'
import { sessionProtocol } from '../../shared/native'
import { nativeBase, nativeToken } from '../platform/session'

export interface Connection {
  send(cmd: ClientCommand): void
  close(): void
}

/** Conexión real: un WebSocket con el servidor de hermesBot, con reconexión automática. */
/** Dirección de una llamada a la web. En el escritorio conectado al servidor, sale por el puente local. En el iPhone, por la dirección guardada. */
export function api(path: string): string {
  const base = window.hermesDesktop?.serverBase?.() || nativeBase()

  if (!base) return path

  try { return new URL(path, base.endsWith('/') ? base : `${base}/`).href } catch { return path }
}

export function connectLive(onEvent: (ev: ServerEvent) => void, onState: (open: boolean) => void, query = '', onDenied: () => void = () => location.reload(), base = ''): Connection {
  let ws: WebSocket | null = null
  let closed = false
  let attempt = 0
  const outbox: ClientCommand[] = []

  const open = () => {
    const root = base || `${location.protocol}//${location.host}`
    const url = new URL(root)
    const proto = url.protocol === 'https:' ? 'wss:' : 'ws:'

    const address = `${proto}//${url.host}/ws${query}`
    const token = nativeToken()

    // El navegador no puede poner cabeceras en el WebSocket. La app manda el pase como subprotocolo.
    ws = token ? new WebSocket(address, [sessionProtocol(token)]) : new WebSocket(address)
    ws.onopen = () => {
      attempt = 0
      onState(true)

      for (const cmd of outbox.splice(0)) {
        ws?.send(JSON.stringify(cmd))
      }
    }
    ws.onmessage = e => {
      try {
        onEvent(JSON.parse(String(e.data)) as ServerEvent)
      } catch {
        /* mensaje ilegible: se ignora */
      }
    }
    ws.onclose = ev => {
      onState(false)

      if (ev.code === 4401) {
        closed = true
        onDenied()

        return
      }

      if (!closed) {
        attempt++
        setTimeout(open, Math.min(1000 * 2 ** attempt, 15000))
      }
    }
  }

  open()

  return {
    send(cmd) {
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(cmd))
      } else if (cmd.t !== 'typing') {
        outbox.push(cmd)
      }
    },
    close() {
      closed = true
      ws?.close()
    }
  }
}

/**
 * App de escritorio: el mismo protocolo, pero por el puente de Electron
 * (contextIsolation, sin Node en la ventana). El proceso principal guarda
 * el estado y lo devuelve al conectar, así no se pierde el primer mensaje.
 */
export function connectDesktop(onEvent: (ev: ServerEvent) => void): Connection {
  const api = window.hermesDesktop

  if (!api) {
    throw new Error('Esta ventana no es la app de escritorio.')
  }

  const queue: ServerEvent[] = []
  let ready = false
  const off = api.onEvent(ev => {
    if (!ready) queue.push(ev)
    else onEvent(ev)
  })

  onEvent({ t: 'hello', snapshot: api.snapshot() })
  ready = true

  for (const ev of queue.splice(0)) onEvent(ev)

  return {
    send(cmd) { api.send(cmd) },
    close() { off() }
  }
}
