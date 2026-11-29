// La sesión del servidor (la cookie, no la contraseña) se guarda cifrada en el Mac.
import { readFileSync, writeFileSync, unlinkSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

export interface SavedServer {
  url: string
  username: string
  sealed: string
  safe: boolean
}

export function normalizeServerUrl(raw: string): string | null {
  try {
    const url = new URL(raw.trim())

    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (url.username || url.password) return null

    return url.origin
  } catch {
    return null
  }
}

export function readSavedServer(dir: string): SavedServer | null {
  try {
    const parsed = JSON.parse(readFileSync(join(dir, 'server.json'), 'utf8')) as Partial<SavedServer>

    if (!parsed.url || !parsed.sealed || typeof parsed.safe !== 'boolean') return null

    return { url: parsed.url, username: String(parsed.username ?? ''), sealed: parsed.sealed, safe: parsed.safe }
  } catch {
    return null
  }
}

export function writeSavedServer(dir: string, saved: SavedServer) {
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'server.json'), JSON.stringify(saved), { mode: 0o600 })
}

export function clearSavedServer(dir: string) {
  try { unlinkSync(join(dir, 'server.json')) } catch { /* no había sesión */ }
}
