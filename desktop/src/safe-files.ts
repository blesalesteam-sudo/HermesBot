import { copyFileSync, mkdirSync, realpathSync, statSync } from 'node:fs'
import { basename, extname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { randomUUID } from 'node:crypto'

const MAX_BYTES = 40 * 1024 * 1024

const INLINE: Record<string, string> = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.pdf': 'application/pdf', '.txt': 'text/plain'
}

/** Rutas que el bot deja escritas en la respuesta. */
export function findBotFiles(text: string): { paths: string[]; clean: string } {
  const paths = new Set<string>()
  let clean = text.replace(/(^|\s)MEDIA:\s*((?:~|\/)[^\s`'")\]]+)/g, (_all, lead: string, path: string) => {
    paths.add(path)

    return lead
  })

  clean = clean.replace(/!?\[([^\]]*)\]\((?:file:\/\/|sandbox:)?((?:~|\/)[^)\s]+)\)/g, (_all, label: string, path: string) => {
    paths.add(path)

    return label
  })

  return { paths: [...paths].slice(0, 8), clean: clean.replace(/\n{3,}/g, '\n\n').trim() }
}

/**
 * Una dirección hermesbot://local/... solo puede caer dentro de la carpeta de la app.
 * `..`, un enlace que sale, o un archivo que no existe, devuelven null.
 */
export function resolveInside(root: string, requestPath: string): string | null {
  if (!root || requestPath.includes('\0')) return null

  let decoded = requestPath

  try { decoded = decodeURIComponent(requestPath) } catch { return null }

  if (decoded.includes('\0') || decoded.split(/[\\/]/).includes('..')) return null

  const abs = resolve(root, decoded.replace(/^[/\\]+/, ''))

  try {
    const realRoot = realpathSync(root)
    const realFile = realpathSync(abs)
    const rel = relative(realRoot, realFile)

    if (!rel || rel.startsWith('..') || isAbsolute(rel) || !statSync(realFile).isFile()) return null

    return realFile
  } catch {
    return null
  }
}

/** Dirección de un archivo que ya vive en la carpeta de la app. Fuera de ella, null. */
export function insideUrl(root: string, source: string): string | null {
  try {
    const realRoot = realpathSync(root)
    const realFile = realpathSync(source)
    const rel = relative(realRoot, realFile)

    if (!rel || rel.startsWith('..') || isAbsolute(rel) || !statSync(realFile).isFile()) return null
    if (statSync(realFile).size > MAX_BYTES) return null

    return `hermesbot://local/${rel.split(sep).map(encodeURIComponent).join('/')}`
  } catch {
    return null
  }
}

/** Copia un archivo que ya está en la carpeta de la app a salidas/ y devuelve su dirección. */
export function publishInside(root: string, source: string): { id: string; name: string; size: number; kind: 'image' | 'file'; url: string } | null {
  const real = (() => {
    try { return realpathSync(source) } catch { return null }
  })()

  if (!real) return null

  let realRoot = root

  try { realRoot = realpathSync(root) } catch { return null }

  const rel = relative(realRoot, real)

  if (!rel || rel.startsWith(`..${sep}`) || rel === '..' || isAbsolute(rel)) return null

  let size = 0

  try {
    const info = statSync(real)

    if (!info.isFile() || info.size <= 0 || info.size > MAX_BYTES) return null

    size = info.size
  } catch {
    return null
  }

  const name = basename(real).slice(0, 120) || 'archivo'
  const id = `${randomUUID()}${extname(name).toLowerCase()}`
  const destDir = join(realRoot, 'salidas')

  mkdirSync(destDir, { recursive: true })
  copyFileSync(real, join(destDir, id))

  const kind = (INLINE[extname(name).toLowerCase()] ?? '').startsWith('image/') ? 'image' as const : 'file' as const

  return { id, name, size, kind, url: `hermesbot://local/salidas/${id}` }
}
