import type { ClientCommand, EngineId } from '../../web/shared/protocol.ts'
import { isEngineId } from './engine-id.ts'

export const Ipc = {
  event: 'hermesbot:event',
  command: 'hermesbot:command',
  snapshot: 'hermesbot:snapshot',
  serverBase: 'hermesbot:server-base',
  serverConnect: 'hermesbot:server-connect',
  serverDisconnect: 'hermesbot:server-disconnect'
} as const

const COMMANDS = new Set<ClientCommand['t']>([
  'send', 'routine', 'typing', 'visible', 'approve', 'clarify', 'secret', 'stop', 'retry', 'edit',
  'hermes.retry', 'user.save', 'user.delete', 'bot.save', 'bot.delete', 'model.get', 'model.key',
  'model.set', 'model.disconnect', 'login.start', 'login.cancel', 'bot.model', 'chat.new', 'chat.open',
  'chat.restore', 'chat.rename', 'chat.delete', 'apps.get', 'app.connect', 'app.finish', 'app.cancel',
  'app.remove', 'telegram.save', 'whatsapp.start', 'whatsapp.stop', 'capturer.get', 'capturer.save',
  'caps.get', 'cap.toggle', 'widgets.get', 'widget.save', 'widget.rotate', 'widget.delete',
  'backup.list', 'backup.auto', 'engine.set'
])

/** La ventana no es de fiar: solo pasan órdenes con un tipo conocido. */
export function parseCommand(raw: unknown): ClientCommand | null {
  if (!raw || typeof raw !== 'object') return null

  const t = (raw as { t?: unknown }).t

  if (typeof t !== 'string' || !COMMANDS.has(t as ClientCommand['t'])) return null

  if (t === 'engine.set' && !isEngineId((raw as { id?: unknown }).id)) return null

  return raw as ClientCommand
}

export function engineIdOf(cmd: ClientCommand): EngineId | undefined {
  return cmd.t === 'engine.set' ? cmd.id : undefined
}
