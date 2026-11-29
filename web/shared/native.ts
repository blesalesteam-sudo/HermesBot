// Lo que la app del iPhone y el servidor tienen que ponerse de acuerdo, sin depender del teléfono.
// La web del navegador no usa nada de aquí salvo para reconocer que una petición no es suya.

/** Orígenes de la app. Cualquier otro sigue siendo un extraño. */
export const NATIVE_ORIGINS = ['capacitor://localhost', 'ionic://localhost']

export function isNativeOrigin(origin: string | undefined | null): boolean {
  if (!origin) return false

  try {
    const url = new URL(origin)

    return NATIVE_ORIGINS.includes(`${url.protocol}//${url.host}`)
  } catch {
    return false
  }
}

/** Dirección que escribió Dani. Sin protocolo se entiende https. Devuelve null si no es una dirección. */
export function normalizeServerUrl(input: string): string | null {
  const trimmed = input.trim()

  if (!trimmed) return null

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`

  try {
    const url = new URL(withProtocol)

    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    if (!url.hostname || url.username || url.password) return null

    return url.origin
  } catch {
    return null
  }
}

/** La conexión en vivo del navegador no puede poner cabeceras. El pase viaja en el subprotocolo. */
export const SESSION_PROTOCOL_PREFIX = 'hb-session.'

export function sessionProtocol(token: string): string {
  return `${SESSION_PROTOCOL_PREFIX}${token}`
}

export function tokenFromProtocols(header: string | string[] | undefined | null): string | null {
  const raw = Array.isArray(header) ? header.join(',') : header || ''

  for (const piece of raw.split(',')) {
    const protocol = piece.trim()

    if (protocol.startsWith(SESSION_PROTOCOL_PREFIX)) {
      const token = protocol.slice(SESSION_PROTOCOL_PREFIX.length)

      return token || null
    }
  }

  return null
}

/** Una imagen o una descarga del servidor no manda la cabecera de sesión sola: hay que pedirla. */
export function needsAuthFetch(url: string, base: string): boolean {
  if (!base || !url || url.startsWith('data:') || url.startsWith('blob:')) return false

  const path = url.startsWith('/') ? url : safePath(url, base)

  if (!path) return false

  return path.startsWith('/files/') || path.startsWith('/api/')
}

function safePath(url: string, base: string): string | null {
  try {
    const absolute = new URL(url)
    const server = new URL(base)

    if (absolute.origin !== server.origin) return null

    return absolute.pathname
  } catch {
    return null
  }
}
