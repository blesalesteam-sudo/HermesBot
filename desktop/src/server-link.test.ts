import { spawn, type ChildProcess } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import WebSocket from 'ws'

import { startServerLink } from './server-link.ts'

function freePort(): Promise<number> {
  return new Promise(resolve => {
    const probe = createServer()

    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address()
      const port = address && typeof address === 'object' ? address.port : 0

      probe.close(() => resolve(port))
    })
  })
}

function waitListen(child: ChildProcess): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('el servidor de prueba no arrancó')), 15000)
    const onExit = (code: number | null) => {
      clearTimeout(timer)
      reject(new Error(`el servidor se cerró (${code})`))
    }

    child.once('exit', onExit)
    const finish = () => {
      clearTimeout(timer)
      child.off('exit', onExit)
      resolve()
    }
    const on = (chunk: Buffer) => {
      if (String(chunk).includes('escuchando')) finish()
    }

    child.stdout?.on('data', on)
    child.stderr?.on('data', on)
  })
}

async function login(base: string, username: string, password: string): Promise<string> {
  const res = await fetch(`${base}/api/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username, password })
  })

  if (!res.ok) throw new Error(`login ${username} ${res.status}`)

  const raw = res.headers.getSetCookie?.().map(item => item.split(';')[0]).join('; ') || res.headers.get('set-cookie')?.split(';')[0] || ''

  if (!raw.includes('hb_session=')) throw new Error('sin cookie')

  return raw
}

function connect(base: string, cookie: string): Promise<{ send: (value: unknown) => void; next: () => Promise<unknown>; close: () => void }> {
  const url = new URL(base)
  const ws = new WebSocket(`ws://${url.host}/ws`, { headers: { cookie, origin: base } })
  const queue: unknown[] = []
  let wait: ((value: unknown) => void) | undefined

  ws.on('message', data => {
    const value = JSON.parse(String(data))

    if (wait) { const done = wait; wait = undefined; done(value) } else queue.push(value)
  })

  return new Promise((resolve, reject) => {
    ws.once('open', () => resolve({
      send(value) { ws.send(JSON.stringify(value)) },
      next: () => queue.length ? Promise.resolve(queue.shift()) : new Promise(done => { wait = done }),
      close: () => ws.terminate()
    }))
    ws.once('error', reject)
  })
}

describe('dos personas en el servidor, también a través de la ventana', () => {
  it('Dani y Ezequiel ven el mismo mensaje, y el puente local también', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'hb-sync-'))
    const port = await freePort()
    const child = spawn(process.execPath, [join(import.meta.dirname, '../../web/node_modules/tsx/dist/cli.mjs'), 'server/index.ts'], {
      cwd: join(import.meta.dirname, '../../web'),
      detached: true,
      env: {
        ...process.env,
        PORT: String(port),
        DATA_DIR: dir,
        SESSION_SECRET: 'secreto-de-prueba-largo',
        SETUP_CODE: 'estreno',
        HERMES_CORE_URL: '',
        HERMES_INTERNAL_TOKEN: ''
      },
      stdio: ['ignore', 'pipe', 'pipe']
    })

    try {
      await waitListen(child)

      const base = `http://127.0.0.1:${port}`
      const setup = await fetch(`${base}/api/setup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username: 'dani', name: 'Dani', password: 'secreto1', code: 'estreno' })
      })

      assert.equal(setup.status, 200)

      const daniCookie = await login(base, 'dani', 'secreto1')
      const dani = await connect(base, daniCookie)
      const hello = await dani.next() as { t: string }

      assert.equal(hello.t, 'hello')
      dani.send({ t: 'user.save', name: 'Ezequiel', username: 'ezequiel', password: 'secreto2' })

      let made = false

      for (let i = 0; i < 8 && !made; i++) {
        const ev = await dani.next() as { t: string; text?: string }

        if (ev.t === 'toast' && ev.text?.includes('Ezequiel')) made = true
      }

      assert.equal(made, true)

      const ezeCookie = await login(base, 'ezequiel', 'secreto2')
      const eze = await connect(base, ezeCookie)

      await eze.next()
      dani.send({ t: 'send', botId: 'hermes', text: 'hola ezequiel' })

      let seen = false

      for (let i = 0; i < 8 && !seen; i++) {
        const ev = await eze.next() as { t: string; msg?: { text?: string } }

        if (ev.t === 'msg' && ev.msg?.text === 'hola ezequiel') seen = true
      }

      assert.equal(seen, true)

      const link = await startServerLink(base, ezeCookie)
      const bridged = await connect(link.base, '')
      const bridgedHello = await bridged.next() as { t: string; snapshot?: { me?: { username?: string }; messages?: Record<string, { text: string }[]> } }

      assert.equal(bridgedHello.t, 'hello')
      assert.equal(bridgedHello.snapshot?.me?.username, 'ezequiel')
      assert.equal((bridgedHello.snapshot?.messages?.hermes ?? []).some(m => m.text === 'hola ezequiel'), true)
      bridged.close()
      await link.close()
      dani.close()
      eze.close()
    } finally {
      const pid = child.pid

      if (pid) {
        try { process.kill(-pid, 'SIGKILL') } catch { child.kill('SIGKILL') }
      }

      await new Promise<void>(resolve => {
        if (child.exitCode !== null || child.signalCode) resolve()
        else child.once('exit', () => resolve())
      })
    }
  })
})
