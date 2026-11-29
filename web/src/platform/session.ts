// Dirección del servidor y pase de la sesión.
// En el iPhone viven en el llavero. La contraseña no se guarda.
// En el navegador esto no se usa: la sesión sigue siendo la cookie.
import { normalizeServerUrl } from '../../shared/native'
import { isNativeApp } from './native'

const KEY = 'hb-native-session'

export interface NativeSession {
  url: string
  token: string
}

let current: NativeSession | null = null

export function nativeBase(): string {
  return current?.url ?? ''
}

export function nativeToken(): string {
  return current?.token ?? ''
}

export function authHeaders(extra?: HeadersInit): Headers {
  const headers = new Headers(extra)
  const token = nativeToken()

  if (token) headers.set('authorization', `Bearer ${token}`)

  return headers
}

function remember(next: NativeSession | null) {
  current = next?.url ? next : null
}

async function plugin() {
  const { SecureStoragePlugin } = await import('capacitor-secure-storage-plugin')

  return SecureStoragePlugin
}

async function readRaw(): Promise<string | null> {
  if (!isNativeApp()) return null

  try {
    const { value } = await (await plugin()).get({ key: KEY })

    return value || null
  } catch {
    return null
  }
}

async function writeRaw(value: string | null): Promise<void> {
  if (!isNativeApp()) return

  const box = await plugin()

  if (value === null) {
    try { await box.remove({ key: KEY }) } catch { /* ya no estaba */ }

    return
  }

  await box.set({ key: KEY, value })
}

export async function loadNativeSession(): Promise<NativeSession | null> {
  const raw = await readRaw()

  if (!raw) {
    remember(null)

    return null
  }

  try {
    const parsed = JSON.parse(raw) as Partial<NativeSession>
    const url = typeof parsed.url === 'string' ? normalizeServerUrl(parsed.url) : null
    const session = url ? { url, token: typeof parsed.token === 'string' ? parsed.token : '' } : null

    remember(session)

    return session
  } catch {
    remember(null)

    return null
  }
}

async function save(session: NativeSession | null): Promise<void> {
  remember(session)
  await writeRaw(session ? JSON.stringify(session) : null)
}

export async function saveNativeServer(url: string): Promise<NativeSession | null> {
  const normalized = normalizeServerUrl(url)

  if (!normalized) return null

  const session = { url: normalized, token: '' }

  await save(session)

  return session
}

export async function saveNativeToken(token: string): Promise<void> {
  if (!current?.url) return

  await save({ url: current.url, token })
}

/** Cierra la sesión y se queda con la dirección, para no pedirla otra vez. */
export async function clearNativeToken(): Promise<void> {
  if (!current?.url) {
    await save(null)

    return
  }

  await save({ url: current.url, token: '' })
}

/** Olvida también la dirección. */
export async function forgetNativeServer(): Promise<void> {
  await save(null)
}
