import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { DEFAULT_BOTS, USER_COLORS } from '../../web/shared/defaults.ts'
import type { Bot, ChatMessage, EngineId, User } from '../../web/shared/protocol.ts'
import { isEngineId } from './engine-id.ts'

export interface ArchivedChat {
  id: string
  botId: string
  engineId: EngineId
  title: string
  ts: number
  sessionId?: string
  messages: ChatMessage[]
}

export interface DeskData {
  version: 1
  engineId: EngineId
  user: User
  bots: Bot[]
  messages: Record<string, ChatMessage[]>
  /** Clave `${motor}:${bot}`. */
  sessions: Record<string, string>
  /** Herramientas que Dani permitió para siempre, en este Mac. */
  alwaysAllow: string[]
  archive: ArchivedChat[]
}

export function freshData(): DeskData {
  const user: User = { id: 'dani', name: 'Dani', username: 'dani', color: USER_COLORS[0]!, admin: true }
  const messages: Record<string, ChatMessage[]> = {}

  for (const bot of DEFAULT_BOTS) messages[bot.id] = []

  return {
    version: 1,
    engineId: 'hermes',
    user,
    bots: DEFAULT_BOTS.map(bot => ({ ...bot })),
    messages,
    sessions: {},
    alwaysAllow: [],
    archive: []
  }
}

function asMessages(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) return []

  return value.filter(m => m && typeof m === 'object' && typeof (m as ChatMessage).id === 'string').map(m => {
    const msg = m as ChatMessage

    return { ...msg, streaming: false }
  })
}

export function normalize(raw: unknown): DeskData {
  const base = freshData()

  if (!raw || typeof raw !== 'object') return base

  const data = raw as Partial<DeskData>

  if (isEngineId(data.engineId)) base.engineId = data.engineId

  if (data.user && typeof data.user === 'object' && data.user.name) {
    base.user = {
      ...base.user,
      name: String(data.user.name).slice(0, 40),
      username: String(data.user.username || 'dani').slice(0, 32),
      avatar: typeof data.user.avatar === 'string' ? data.user.avatar : undefined,
      color: typeof data.user.color === 'string' ? data.user.color : base.user.color
    }
  }

  if (Array.isArray(data.bots) && data.bots.length && data.bots.every(b => b && b.id && b.name)) {
    base.bots = data.bots.map(b => ({
      id: String(b.id).slice(0, 40),
      name: String(b.name).slice(0, 40),
      role: String(b.role ?? '').slice(0, 80),
      color: String(b.color || '#6d5bd0'),
      persona: b.persona ? String(b.persona).slice(0, 2000) : undefined
    }))
    base.messages = {}

    for (const bot of base.bots) base.messages[bot.id] = []
  }

  if (data.messages && typeof data.messages === 'object') {
    for (const bot of base.bots) {
      base.messages[bot.id] = asMessages((data.messages as Record<string, unknown>)[bot.id])
    }
  }

  if (data.sessions && typeof data.sessions === 'object') {
    for (const [key, value] of Object.entries(data.sessions)) {
      if (typeof value === 'string' && value) base.sessions[key] = value
    }
  }

  if (Array.isArray(data.alwaysAllow)) {
    base.alwaysAllow = [...new Set(data.alwaysAllow.filter((name): name is string => typeof name === 'string' && name.length > 0 && name.length < 80))]
  }

  if (Array.isArray(data.archive)) {
    base.archive = data.archive.filter(c => c && c.id && c.botId && Array.isArray(c.messages)).map(c => ({
      id: String(c.id),
      botId: String(c.botId),
      engineId: isEngineId(c.engineId) ? c.engineId : 'hermes',
      title: String(c.title || 'Conversación').slice(0, 80),
      ts: Number(c.ts) || Date.now(),
      sessionId: c.sessionId ? String(c.sessionId) : undefined,
      messages: asMessages(c.messages)
    }))
  }

  return base
}

export function loadData(dir: string): DeskData {
  mkdirSync(dir, { recursive: true })

  const file = join(dir, 'hermesbot.json')

  try {
    return normalize(JSON.parse(readFileSync(file, 'utf8')))
  } catch (error) {
    const missing = (error as NodeJS.ErrnoException).code === 'ENOENT'

    if (!missing) {
      try { renameSync(file, `${file}.roto`) } catch { /* se queda el archivo */ }
    }

    return freshData()
  }
}

export function saveData(dir: string, data: DeskData) {
  mkdirSync(dir, { recursive: true })

  const file = join(dir, 'hermesbot.json')
  const tmp = `${file}.tmp`

  writeFileSync(tmp, JSON.stringify(data))
  renameSync(tmp, file)
}
