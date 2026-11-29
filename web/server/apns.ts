// Avisos del iPhone (Apple Push Notification service).
// No hace nada hasta que el servidor tenga la cuenta de desarrollador de pago.
// Las variables están en .env.example. Ninguna clave vive en el repositorio.
import { createPrivateKey, sign } from 'node:crypto'
import http2 from 'node:http2'

import { persist, saved } from './store.ts'

export interface ApnsDevice {
  userId: string
  token: string
  ts: number
}

export interface ApnsNote {
  title: string
  body: string
  tag: string
  botId: string
}

const MAX_DEVICES_PER_USER = 8

export interface ApnsSettings {
  configured: boolean
  keyId: string
  teamId: string
  bundleId: string
  key: string
  host: string
}

/** Lee la configuración cada vez: así un cambio de variables no exige acordarse de un caché. */
export function apnsSettings(env: NodeJS.ProcessEnv = process.env): ApnsSettings {
  const keyId = env.APNS_KEY_ID?.trim() || ''
  const teamId = env.APNS_TEAM_ID?.trim() || ''
  const bundleId = env.APNS_BUNDLE_ID?.trim() || 'com.hermesbot.ios'
  const key = (env.APNS_KEY || '').replace(/\\n/g, '\n').trim()
  const production = env.APNS_PRODUCTION === '1'
  const configured = Boolean(keyId && teamId && key.includes('BEGIN PRIVATE KEY'))

  return {
    configured,
    keyId,
    teamId,
    bundleId,
    key,
    host: production ? 'api.push.apple.com' : 'api.sandbox.push.apple.com'
  }
}

export function hasApnsDevices(): boolean {
  return !!saved.apnsDevices?.length
}

function devices(): ApnsDevice[] {
  return (saved.apnsDevices ??= [])
}

export function addApnsDevice(userId: string, rawToken: string): { ok: boolean; configured: boolean; error?: string } {
  const token = rawToken.trim().toLowerCase()
  const settings = apnsSettings()

  if (!/^[0-9a-f]{32,200}$/.test(token)) {
    return { ok: false, configured: settings.configured, error: 'El identificador del iPhone no es válido.' }
  }

  const list = devices()
  const mine = list.filter(d => d.userId === userId && d.token !== token).slice(-(MAX_DEVICES_PER_USER - 1))

  saved.apnsDevices = [...list.filter(d => d.userId !== userId && d.token !== token), ...mine, { userId, token, ts: Date.now() }]
  persist()

  return { ok: true, configured: settings.configured }
}

export function removeApnsDevice(rawToken: string) {
  const token = rawToken.trim().toLowerCase()

  if (!saved.apnsDevices) return

  const before = saved.apnsDevices.length

  saved.apnsDevices = saved.apnsDevices.filter(d => d.token !== token)

  if (saved.apnsDevices.length !== before) persist()
}

/** Firma el pase de Apple (ES256). Se prueba sin llamar a Apple. */
export function signApnsJwt(keyPem: string, keyId: string, teamId: string, now = Date.now()): string {
  const header = Buffer.from(JSON.stringify({ alg: 'ES256', kid: keyId })).toString('base64url')
  const payload = Buffer.from(JSON.stringify({ iss: teamId, iat: Math.floor(now / 1000) })).toString('base64url')
  const data = `${header}.${payload}`
  const signature = sign('sha256', Buffer.from(data), { key: createPrivateKey(keyPem), dsaEncoding: 'ieee-p1363' })

  return `${data}.${signature.toString('base64url')}`
}

let cached: { token: string; until: number } | null = null

function jwt(settings: ApnsSettings): string {
  const now = Date.now()

  if (cached && cached.until > now) return cached.token

  const token = signApnsJwt(settings.key, settings.keyId, settings.teamId, now)

  cached = { token, until: now + 50 * 60 * 1000 }

  return token
}

function post(host: string, path: string, headers: Record<string, string>, body: string): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const client = http2.connect(`https://${host}`)
    let settled = false
    const done = (error?: Error, result?: { status: number; body: string }) => {
      if (settled) return

      settled = true
      client.close()

      if (error) reject(error)
      else resolve(result!)
    }

    client.on('error', error => done(error))

    const req = client.request({ ':method': 'POST', ':path': path, ...headers })
    const chunks: string[] = []
    let status = 0

    req.setEncoding('utf8')
    req.on('response', response => { status = Number(response[':status'] || 0) })
    req.on('data', chunk => chunks.push(chunk))
    req.on('end', () => done(undefined, { status, body: chunks.join('') }))
    req.on('error', error => done(error))
    req.end(body)
  })
}

/** Manda el aviso a los iPhone apuntados. Sin configuración, no llama a Apple. */
export async function sendApns(userIds: string[], note: ApnsNote): Promise<void> {
  const settings = apnsSettings()
  const targets = saved.apnsDevices?.filter(d => userIds.includes(d.userId)) ?? []

  if (!settings.configured || !targets.length) return

  const body = JSON.stringify({
    aps: { alert: { title: note.title, body: note.body.replace(/[*_`#>|]/g, '').replace(/\s+/g, ' ').slice(0, 160) }, sound: 'default' },
    botId: note.botId,
    tag: note.tag
  })
  const token = jwt(settings)

  await Promise.all(targets.map(async device => {
    try {
      const result = await post(settings.host, `/3/device/${device.token}`, {
        authorization: `bearer ${token}`,
        'apns-topic': settings.bundleId,
        'apns-push-type': 'alert',
        'apns-priority': '10'
      }, body)
      const reason = result.body.includes('BadDeviceToken') || result.body.includes('Unregistered')

      if (result.status === 410 || (result.status === 400 && reason)) removeApnsDevice(device.token)
      else if (result.status !== 200) console.warn('[avisos] Apple no aceptó un aviso:', result.status)
    } catch (error) {
      console.warn('[avisos] no se pudo hablar con Apple:', (error as Error).message)
    }
  }))
}
