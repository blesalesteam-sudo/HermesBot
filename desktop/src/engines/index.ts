import type { EngineId } from '../../../web/shared/protocol.ts'
import { isEngineId } from '../engine-id.ts'
import { createClaudeEngine, type ClaudeDeps } from './claude-code.ts'
import { createHermesEngine, type HermesDeps } from './hermes.ts'
import { createSimulatedEngine } from './simulated.ts'
import type { Engine } from './types.ts'

export interface EngineBag {
  claude?: ClaudeDeps
  hermes?: HermesDeps
  /** Milisegundos entre trozos del motor simulado. */
  simulatedChunkMs?: number
}

export function createEngines(bag: EngineBag = {}): Record<EngineId, Engine> {
  return {
    'claude-code': createClaudeEngine(bag.claude),
    hermes: createHermesEngine(bag.hermes),
    simulado: createSimulatedEngine(bag.simulatedChunkMs)
  }
}

export { isEngineId }
