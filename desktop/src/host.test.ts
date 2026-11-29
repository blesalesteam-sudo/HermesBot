import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { reduce } from '../../web/src/lib/store.ts'
import { loadData } from './disk.ts'
import { createEngines } from './engines/index.ts'
import { DesktopHost } from './host.ts'
import { parseCommand } from './ipc.ts'
import type { ServerEvent } from '../../web/shared/protocol.ts'

const engines = () => createEngines({
  simulatedChunkMs: 1,
  claude: { env: {}, find: () => null, auth: async () => 'out' },
  hermes: { env: {}, find: () => null }
})

const waitFor = async (ok: () => boolean) => {
  const start = Date.now()

  while (!ok()) {
    if (Date.now() - start > 3000) throw new Error('se agotó la espera')

    await new Promise(resolve => setTimeout(resolve, 10))
  }
}

describe('órdenes del puente', () => {
  it('deja pasar el chat y rechaza lo que no es una orden', () => {
    assert.equal(parseCommand(null), null)
    assert.equal(parseCommand({ t: 'borrar-todo' }), null)
    assert.equal(parseCommand({ t: 'engine.set', id: 'otro' }), null)
    assert.equal(parseCommand({ t: 'send', botId: 'hermes', text: 'hola' })?.t, 'send')
    assert.equal(parseCommand({ t: 'engine.set', id: 'simulado' })?.t, 'engine.set')
  })
})

describe('escritorio con el motor simulado', () => {
  it('responde, guarda la conversación en el Mac y la vuelve a abrir', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'hb-desk-'))
    const host = new DesktopHost({ dataDir: dir, cwd: dir, engines: engines(), engineId: 'simulado' })
    const events: ServerEvent[] = []

    host.setSink(ev => events.push(ev))
    await host.init()
    host.handle({ t: 'send', botId: 'hermes', text: 'hola escritorio' })

    await waitFor(() => (host.snapshot().messages.hermes ?? []).some(m => m.role === 'assistant' && !m.streaming && m.text.includes('hola escritorio')))

    const again = new DesktopHost({ dataDir: dir, cwd: dir, engines: engines() })

    await again.init()

    const saved = again.snapshot()
    const assistant = (saved.messages.hermes ?? []).find(m => m.role === 'assistant')

    assert.equal(saved.engine?.id, 'simulado')
    assert.match(assistant?.text ?? '', /respuesta simulada/)
    assert.match(assistant?.text ?? '', /hola escritorio/)
    assert.equal(loadData(dir).engineId, 'simulado')
    assert.ok(events.some(ev => ev.t === 'delta'))
  })

  it('al elegir Claude sin CLI, el chat explica el comando para instalarlo', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'hb-desk-'))
    const host = new DesktopHost({ dataDir: dir, cwd: dir, engines: engines(), engineId: 'claude-code' })

    await host.init()

    const info = host.snapshot().engine

    assert.equal(info?.ready, false)
    assert.match(info?.detail ?? '', /npm install -g @anthropic-ai\/claude-code/)
    assert.match(info?.detail ?? '', /\n {2}claude\n/)
  })

  it('la interfaz reutilizada entiende el aviso del motor', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'hb-desk-'))
    const host = new DesktopHost({ dataDir: dir, cwd: dir, engines: engines(), engineId: 'simulado' })

    await host.init()

    const state = reduce(null, { t: 'hello', snapshot: host.snapshot() })

    assert.equal(state?.engine?.id, 'simulado')
    assert.equal(state?.me.name, 'Dani')
    assert.ok(state && state.bots.length > 1)
  })
})
