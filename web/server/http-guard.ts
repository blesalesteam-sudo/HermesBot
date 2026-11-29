// Quién puede llamar al servidor.
// La web solo acepta su propio origen (o ninguna cabecera, que es la misma máquina).
// La app del iPhone llega desde capacitor://localhost: se le contesta con permiso de navegador
// y, al entrar, con un pase. Un origen cualquiera sigue recibiendo un rechazo.
import type { IncomingMessage, ServerResponse } from 'node:http'

import { isNativeOrigin } from '../shared/native.ts'

export function requestOrigin(req: IncomingMessage): string {
  const origin = req.headers.origin

  return typeof origin === 'string' ? origin : ''
}

export function originAllowed(req: IncomingMessage): boolean {
  const origin = requestOrigin(req)

  if (!origin) return true
  if (isNativeOrigin(origin)) return true

  try {
    return new URL(origin).host === req.headers.host
  } catch {
    return false
  }
}

/** Cabeceras para que la app pueda leer la respuesta. En la web no se añaden. */
export function applyNativeCors(req: IncomingMessage, res: ServerResponse): boolean {
  const origin = requestOrigin(req)

  if (!isNativeOrigin(origin)) return false

  res.setHeader('access-control-allow-origin', origin)
  res.setHeader('access-control-allow-headers', 'authorization, content-type, x-hermes-client')
  res.setHeader('access-control-allow-methods', 'GET, POST, HEAD, OPTIONS')
  res.setHeader('access-control-max-age', '600')
  res.setHeader('vary', 'Origin')

  return true
}
