import { existsSync, statSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import { homedir } from 'node:os'

function isFile(path: string): boolean {
  try {
    return existsSync(path) && statSync(path).isFile()
  } catch {
    return false
  }
}

/**
 * Busca un ejecutable. La app abierta desde el Finder no hereda el PATH de
 * la Terminal, así que también mira los sitios habituales del Mac.
 */
export function findBinary(name: string, extra: string[], env: NodeJS.ProcessEnv = process.env): string | null {
  const override = name === 'claude' ? env.CLAUDE_CLI : name === 'hermes' ? env.HERMES_CLI : undefined

  if (override && isFile(override)) return override

  for (const dir of (env.PATH ?? '').split(delimiter)) {
    if (!dir) continue

    const candidate = join(dir, name)

    if (isFile(candidate)) return candidate
  }

  for (const candidate of extra) {
    if (isFile(candidate)) return candidate
  }

  return null
}

export function claudeExtraPaths(home = homedir()): string[] {
  return [
    '/opt/homebrew/bin/claude',
    '/usr/local/bin/claude',
    join(home, '.local/bin/claude'),
    join(home, '.claude/local/claude'),
    join(home, '.npm-global/bin/claude'),
    join(home, '.volta/bin/claude')
  ]
}

export function hermesExtraPaths(home = homedir()): string[] {
  return [
    '/opt/homebrew/bin/hermes',
    '/usr/local/bin/hermes',
    join(home, '.local/bin/hermes'),
    join(home, '.hermes/bin/hermes'),
    join(home, '.volta/bin/hermes')
  ]
}

/** PATH con el que lanzamos el CLI, también si la app no vino de la Terminal. */
export function desktopPath(env: NodeJS.ProcessEnv = process.env, home = homedir()): string {
  const prefix = [
    '/opt/homebrew/bin',
    '/usr/local/bin',
    join(home, '.local/bin'),
    join(home, '.npm-global/bin'),
    join(home, '.volta/bin')
  ]

  return [...prefix, env.PATH ?? ''].filter(Boolean).join(delimiter)
}
