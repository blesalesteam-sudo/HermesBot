import type { EngineId } from '../../web/shared/protocol.ts'

export function isEngineId(value: unknown): value is EngineId {
  return value === 'claude-code' || value === 'hermes' || value === 'simulado'
}
