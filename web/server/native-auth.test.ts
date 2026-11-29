import assert from 'node:assert/strict'
import { spawn, type ChildProcess } from 'node:child_process'
import { generateKeyPairSync, verify } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'

import { WebSocket } from 'ws'

import { isNativeOrigin, needsAuthFetch, normalizeServerUrl, sessionProtocol, tokenFromProtocols } from '../shared/native.ts'
import { originAllowed, requestOrigin } from './http-guard.ts'

describe('dirección y origen de la app', () => {
  it('acepta la dirección del servidor y rechaza lo que no lo es', () => {
    assert.equal(normalizeServerUrl('  https://hermes.ejemplo.app/chat  '), 'https://hermes.ejemplo.app')
    assert.equal(normalizeServerUrl('hermes.ejemplo.app'), 'https://hermes.ejemplo.app')
    assert.equal(normalizeServerUrl('http://127.0.0.1:3000'), 'http://127.0.0.1:3000')
    assert.equal(normalizeServerUrl(''), null)
    assert.equal(normalizeServerUrl('javascript:alert(1)'), null)
    assert.equal(normalizeServerUrl('https://user:pass@hermes.ejemplo.app'), null)
  })

  it('solo reconoce el origen de la app', () => {
    assert.equal(isNativeOrigin('capacitor://localhost'), true)
    assert.equal(isNativeOrigin('ionic://localhost'), true)
    assert.equal(isNativeOrigin('https://evil.example'), false)
    assert.equal(isNativeOrigin('https://localhost'), false)
    assert.equal(isNativeOrigin(''), false)
    assert.equal(tokenFromProtocols('hb-session.abc.1.2.firma'), 'abc.1.2.firma')
    assert.equal(tokenFromProtocols('otra, hb-session.pase'), 'pase')
    assert.equal(tokenFromProtocols(undefined), null)
    assert.equal(sessionProtocol('pase'), 'hb-session.pase')
  })

  it('pide la sesión para archivos del servidor y no para una foto ya en línea', () => {
    assert.equal(needsAuthFetch('/files/uno', 'https://hermes.ejemplo.app'), true)
    assert.equal(needsAuthFetch('https://hermes.ejemplo.app/api/backup', 'https://hermes.ejemplo.app'), true)
    assert.equal(needsAuthFetch('https://otro.example/files/uno', 'https://hermes.ejemplo.app'), false)
    assert.equal(needsAuthFetch('data:image/png;base64,aaaa', 'https://hermes.ejemplo.app'), false)
  })

  it('un origen cualquiera no pasa y el de la app sí', () => {
    const req = (origin?: string) => ({ headers: { origin, host: 'hermes.ejemplo.app' } }) as unknown as Parameters<typeof originAllowed>[0]

    assert.equal(originAllowed(req()), true)
    assert.equal(originAllowed(req('https://hermes.ejemplo.app')), true)
    assert.equal(originAllowed(req('capacitor://localhost')), true)
    assert.equal(originAllowed(req('https://evil.example')), false)
    assert.equal(requestOrigin(req('capacitor://localhost')), 'capacitor://localhost')
  })
})

describe('firma del aviso de Apple, sin llamar a Apple', () => {
  it('firma y se puede comprobar', async () => {
    process.env.DATA_DIR ??= mkdtempSync(join(tmpdir(), 'hb-apns-'))
    process.env.SESSION_SECRET ??= 'secreto-de-prueba-largo'

    const { signApnsJwt, apnsSettings, addApnsDevice } = await import('./apns.ts')
    const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
    const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString()
    const jwt = signApnsJwt(pem, 'KEYID', 'TEAMID', 1_700_000_000_000)
    const [header, payload, signature] = jwt.split('.')

    assert.equal(JSON.parse(Buffer.from(header!, 'base64url').toString()).kid, 'KEYID')
    assert.equal(JSON.parse(Buffer.from(payload!, 'base64url').toString()).iss, 'TEAMID')
    assert.equal(verify('sha256', Buffer.from(`${header}.${payload}`), { key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature!, 'base64url')), true)
    assert.equal(apnsSettings({}).configured, false)

    const saved = addApnsDevice('dani', 'ab'.repeat(32))

    assert.equal(saved.ok, true)
    assert.equal(saved.configured, false)
    assert.equal(addApnsDevice('dani', 'no-es-un-token').ok, false)
  })
})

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

describe('el servidor distingue la web de la app', () => {
  it('la web no recibe el pase y la app sí, y con ese pase entra en el chat', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'hb-ios-'))
    const port = await freePort()
    const child = spawn(process.execPath, [join(import.meta.dirname, '../node_modules/tsx/dist/cli.mjs'), 'server/index.ts'], {
      cwd: join(import.meta.dirname, '..'),
      detached: true,
      env: {
        ...process.env,
        PORT: String(port),
        DATA_DIR: dir,
        SESSION_SECRET: 'secreto-de-prueba-largo',
        SETUP_CODE: 'estreno',
        HERMES_CORE_URL: '',
        HERMES_INTERNAL_TOKEN: '',
        APNS_KEY: '',
        APNS_KEY_ID: '',
        APNS_TEAM_ID: ''
      },
      stdio: ['ignore', 'pipe', 'pipe']
    })

    try {
      await waitListen(child)

      const base = `http://127.0.0.1:${port}`
      const body = JSON.stringify({ username: 'dani', name: 'Dani', password: 'secreto1', code: 'estreno' })
      const web = await fetch(`${base}/api/setup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body
      })
      const webBody = await web.json() as { ok?: boolean; token?: string }

      assert.equal(web.status, 200)
      assert.equal(webBody.ok, true)
      assert.equal(webBody.token, undefined)
      assert.match(web.headers.get('set-cookie') || '', /hb_session=/)

      const foreign = await fetch(`${base}/api/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'https://evil.example' },
        body: JSON.stringify({ username: 'dani', password: 'secreto1' })
      })

      assert.equal(foreign.status, 403)

      const phone = await fetch(`${base}/api/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'capacitor://localhost' },
        body: JSON.stringify({ username: 'dani', password: 'secreto1' })
      })
      const phoneBody = await phone.json() as { ok?: boolean; token?: string }

      assert.equal(phone.status, 200)
      assert.equal(phone.headers.get('access-control-allow-origin'), 'capacitor://localhost')
      assert.equal(typeof phoneBody.token, 'string')
      assert.match(phone.headers.get('set-cookie') || '', /hb_session=/)

      const me = await fetch(`${base}/api/me`, { headers: { authorization: `Bearer ${phoneBody.token}` } })

      assert.equal(me.status, 200)

      const preflight = await fetch(`${base}/api/login`, {
        method: 'OPTIONS',
        headers: { origin: 'capacitor://localhost', 'access-control-request-method': 'POST' }
      })

      assert.equal(preflight.status, 204)
      assert.equal(preflight.headers.get('access-control-allow-origin'), 'capacitor://localhost')

      const browser = await fetch(`${base}/api/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username: 'dani', password: 'secreto1' })
      })
      const browserBody = await browser.json() as { token?: string }

      assert.equal(browser.status, 200)
      assert.equal(browserBody.token, undefined)

      const hello = await new Promise<{ t?: string }>((resolve, reject) => {
        const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`, [sessionProtocol(phoneBody.token!)], {
          headers: { origin: 'capacitor://localhost' }
        })

        ws.once('message', data => {
          ws.close()
          resolve(JSON.parse(String(data)) as { t?: string })
        })
        ws.once('error', reject)
      })

      assert.equal(hello.t, 'hello')

      const pointed = await fetch(`${base}/api/push/apns`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${phoneBody.token}`,
          origin: 'capacitor://localhost'
        },
        body: JSON.stringify({ token: 'cd'.repeat(32) })
      })
      const pointedBody = await pointed.json() as { ok?: boolean; configured?: boolean }

      assert.equal(pointed.status, 200)
      assert.equal(pointedBody.ok, true)
      assert.equal(pointedBody.configured, false)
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
