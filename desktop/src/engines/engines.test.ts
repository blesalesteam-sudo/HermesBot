import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { API_KEY_WARNING, CLAUDE_INSTALL, CLAUDE_LOGIN } from './copy.ts'
import { createClaudeEngine, interpretAuth } from './claude-code.ts'
import { findBinary } from './find-cli.ts'
import { consumeSdkMessage, emptyAcc } from './sdk-messages.ts'
import { createSimulatedEngine } from './simulated.ts'
import type { TurnHooks } from './types.ts'

describe('sesión de Claude Code', () => {
  it('reconoce si hay sesión, si falta, o si el comando no existe', () => {
    assert.equal(interpretAuth(0, 'Logged in as Dani\nSign-in: Claude Max', ''), 'in')
    assert.equal(interpretAuth(1, '', 'Not logged in. Please run claude'), 'out')
    assert.equal(interpretAuth(1, '', 'error: unknown command auth'), 'unknown')
  })

  it('explica cómo instalarlo, con el comando exacto, si no está el CLI', async () => {
    const engine = createClaudeEngine({ env: {}, find: () => null, auth: async () => 'out' })
    const status = await engine.check()

    assert.equal(status.ready, false)
    assert.match(status.detail, /npm install -g @anthropic-ai\/claude-code/)
    assert.match(status.detail, /\n {2}claude\n/)
    assert.equal(status.detail, CLAUDE_INSTALL)
  })

  it('explica cómo entrar si el CLI está pero no hay sesión', async () => {
    const engine = createClaudeEngine({
      env: {},
      find: () => '/opt/homebrew/bin/claude',
      auth: async () => 'out'
    })
    const status = await engine.check()

    assert.equal(status.ready, false)
    assert.equal(status.detail, CLAUDE_LOGIN)
    assert.match(status.detail, /\n {2}claude\n/)
  })

  it('avisa si ANTHROPIC_API_KEY sustituiría a la suscripción', async () => {
    const engine = createClaudeEngine({
      env: { ANTHROPIC_API_KEY: 'sk-ant-de-prueba' },
      find: () => '/opt/homebrew/bin/claude',
      auth: async () => 'in'
    })
    const status = await engine.check()

    assert.equal(status.ready, true)
    assert.equal(status.apiKeyWarning, API_KEY_WARNING)
    assert.match(status.apiKeyWarning!, /ANTHROPIC_API_KEY/)
    assert.match(status.apiKeyWarning!, /suscripción/)
  })
})

describe('buscar el ejecutable', () => {
  it('lo encuentra en PATH y en una ruta fija del Mac', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hb-cli-'))
    writeFileSync(join(dir, 'claude'), '')

    assert.equal(findBinary('claude', [], { PATH: dir }), join(dir, 'claude'))
    assert.equal(findBinary('claude', [join(dir, 'claude')], { PATH: '' }), join(dir, 'claude'))
    assert.equal(findBinary('claude', [], { PATH: dir, CLAUDE_CLI: join(dir, 'claude') }), join(dir, 'claude'))
    assert.equal(findBinary('claude', [], { PATH: '' }), null)
  })
})

describe('mensajes del Agent SDK', () => {
  it('no repite el texto que ya llegó en trozos', () => {
    const acc = emptyAcc()
    const chunks: string[] = []
    const hooks: TurnHooks = {
      onSession() {},
      onText(delta) { chunks.push(delta) },
      onToolStart() {},
      onToolEnd() {}
    }

    consumeSdkMessage(acc, {
      type: 'stream_event',
      session_id: 'sesion-1',
      event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Hola' } }
    }, hooks)
    consumeSdkMessage(acc, {
      type: 'stream_event',
      session_id: 'sesion-1',
      event: { type: 'content_block_delta', delta: { type: 'text_delta', text: ' Dani' } }
    }, hooks)
    consumeSdkMessage(acc, {
      type: 'assistant',
      session_id: 'sesion-1',
      message: { content: [{ type: 'text', text: 'Hola Dani' }, { type: 'tool_use', id: 'tool-1', name: 'Read', input: { file_path: 'notas.txt' } }] }
    }, hooks)

    assert.deepEqual(chunks, ['Hola', ' Dani'])
    assert.equal(acc.sessionId, 'sesion-1')
    assert.equal(acc.tools.has('tool-1'), true)
  })

  it('pinta el texto de una vez si no hubo trozos, y traduce un fallo de sesión', () => {
    const acc = emptyAcc()
    let text = ''
    const hooks: TurnHooks = {
      onSession() {},
      onText(delta) { text += delta },
      onToolStart() {},
      onToolEnd() {}
    }

    consumeSdkMessage(acc, {
      type: 'assistant',
      message: { content: [{ type: 'text', text: 'Listo.' }] }
    }, hooks)
    const failure = consumeSdkMessage(emptyAcc(), {
      type: 'result',
      subtype: 'error',
      is_error: true,
      errors: ['Not logged in']
    }, hooks)

    assert.equal(text, 'Listo.')
    assert.match(failure ?? '', /claude/)
  })
})

describe('motor simulado', () => {
  it('escribe por trozos y se puede parar', async () => {
    const engine = createSimulatedEngine(2)
    const ctrl = new AbortController()
    let text = ''

    const running = engine.run({
      botId: 'hermes',
      botName: 'Hermes',
      text: 'hola',
      cwd: '/tmp',
      signal: ctrl.signal
    }, {
      onSession() {},
      onText(delta) {
        text += delta
        if (text.length > 8) ctrl.abort()
      },
      onToolStart() {},
      onToolEnd() {}
    })
    const result = await running

    assert.equal(result.aborted, true)
    assert.match(text, /^Esto/)
    assert.ok(text.length < 40)
  })
})

describe('motor Claude con una sesión fingida', () => {
  it('pide permiso para la terminal y deja pasar una lectura', async () => {
    const asked: string[] = []
    const engine = createClaudeEngine({
      env: {},
      find: () => '/opt/homebrew/bin/claude',
      auth: async () => 'in',
      query: ({ options }) => ({
        async *[Symbol.asyncIterator]() {
          const canUse = options.canUseTool as (name: string, input: Record<string, unknown>, opts: { toolUseID?: string }) => Promise<{ behavior: string }>
          const read = await canUse('Read', { file_path: 'notas.txt' }, { toolUseID: 'r1' })
          const bash = await canUse('Bash', { command: 'ls' }, { toolUseID: 'b1' })

          yield {
            type: 'assistant',
            session_id: 'sesion-real',
            message: { content: [{ type: 'text', text: `${read.behavior}/${bash.behavior}` }] }
          }
        }
      })
    })
    let text = ''
    let session = ''

    await engine.run({
      botId: 'hermes',
      botName: 'Hermes',
      persona: 'Respondes en español.',
      text: 'mira esto',
      cwd: '/tmp',
      signal: new AbortController().signal
    }, {
      onSession(id) { session = id },
      onText(delta) { text += delta },
      onToolStart() {},
      onToolEnd() {},
      onPermission(req) {
        asked.push(req.title)

        return Promise.resolve('deny')
      }
    })

    assert.equal(session, 'sesion-real')
    assert.equal(text, 'allow/deny')
    assert.deepEqual(asked, ['Ejecutó un comando'])
  })

  it('recuerda un permiso solo en esa conversación de ese bot', async () => {
    let asks = 0
    const engine = createClaudeEngine({
      env: {},
      find: () => '/opt/homebrew/bin/claude',
      auth: async () => 'in',
      query: ({ options }) => ({
        async *[Symbol.asyncIterator]() {
          const canUse = options.canUseTool as (name: string, input: Record<string, unknown>, opts: { toolUseID?: string }) => Promise<{ behavior: string }>
          const result = await canUse('Bash', { command: 'ls' }, { toolUseID: 'b' })

          yield { type: 'assistant', session_id: 's', message: { content: [{ type: 'text', text: result.behavior }] } }
        }
      })
    })
    const hooks = {
      onSession() {},
      onText() {},
      onToolStart() {},
      onToolEnd() {},
      onPermission() {
        asks += 1

        return Promise.resolve('session' as const)
      }
    }
    const base = { botName: 'Hermes', text: 'x', cwd: '/tmp', signal: new AbortController().signal, sessionId: 'misma' }

    await engine.run({ ...base, botId: 'hermes' }, hooks)
    await engine.run({ ...base, botId: 'hermes' }, hooks)
    await engine.run({ ...base, botId: 'setter' }, hooks)

    assert.equal(asks, 2)
  })
})
