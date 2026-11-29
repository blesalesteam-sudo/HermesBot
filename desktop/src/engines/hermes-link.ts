// Puente mínimo con el cliente oficial del gateway (el mismo que usa la web).
// Este archivo lo empaqueta esbuild; el comprobador de tipos no lo sigue,
// porque el cliente vendido es enorme y la web tampoco lo typechequea.
import WebSocket from 'ws'

import { GatewayClient } from '../../../web/server/vendor/hermes-shared/node/gateway-client.ts'

export interface HermesAttach {
  url: string
  protocols: string[]
  profile_id?: string
  instance_id?: string
}

export interface HermesEvent {
  type: string
  session_id?: string
  payload?: Record<string, unknown>
}

export interface HermesServerRequest {
  method: string
  params: Record<string, unknown>
  respond: (result: Record<string, unknown>) => void
  fail: (code: number, message: string) => void
}

export interface HermesSocket {
  request(method: string, params: Record<string, unknown>): Promise<unknown>
  onEvent(cb: (ev: HermesEvent) => void): () => void
  /** Devuelve true si esa petición ya tiene respuesta. Si nadie la coge, se rechaza para que Hermes no espere. */
  onRequest(cb: (req: HermesServerRequest) => boolean): () => void
  close(): void
}

/** Abre el gateway y resuelve cuando Hermes dice que está listo. */
export function openHermesSocket(attach: HermesAttach): Promise<HermesSocket> {
  return new Promise((resolve, reject) => {
    const gw = new GatewayClient({
      connect: async () => ({
        url: attach.url,
        protocols: attach.protocols,
        profile_id: attach.profile_id || 'default',
        instance_id: attach.instance_id || 'hermesbot-escritorio'
      }),
      client: { name: 'hermesbot-escritorio', version: '0.1.0' },
      startupTimeoutMs: 20_000,
      fallbackWebSocket: WebSocket as unknown as typeof globalThis.WebSocket
    })
    const handlers = new Set<(ev: HermesEvent) => void>()
    const requestHandlers = new Set<(req: HermesServerRequest) => boolean>()
    let opened = false
    const timer = setTimeout(() => fail(new Error('Hermes no respondió a tiempo.')), 25_000)

    const fail = (error: Error) => {
      if (opened) return

      opened = true
      clearTimeout(timer)

      try { gw.kill('error') } catch { /* ya cerrado */ }

      reject(error)
    }

    gw.on('event', (ev: HermesEvent) => {
      if (ev?.type === 'gateway.ready' && !opened) {
        opened = true
        clearTimeout(timer)
        resolve({
          request: (method, params) => gw.request(method, params),
          onEvent(cb) {
            handlers.add(cb)

            return () => handlers.delete(cb)
          },
          onRequest(cb) {
            requestHandlers.add(cb)

            return () => requestHandlers.delete(cb)
          },
          close() {
            try { gw.kill('cerrar') } catch { /* ya cerrado */ }
          }
        })
      }

      if (ev?.type === 'gateway.start_timeout' && !opened) {
        const tail = ev.payload?.stderr_tail

        fail(new Error(typeof tail === 'string' && tail.trim() ? tail.slice(0, 300) : 'Hermes no arrancó.'))
      }

      for (const cb of handlers) cb(ev)
    })
    gw.on('request', (req: HermesServerRequest) => {
      for (const cb of requestHandlers) {
        if (cb(req)) return
      }

      req.fail?.(-32601, 'hermesbot de escritorio no contesta a esta petición')
    })
    gw.on('exit', () => fail(new Error('Se cerró la conexión con Hermes.')))
    gw.start()
    gw.drain()
  })
}
