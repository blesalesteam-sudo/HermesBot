// Avisos del iPhone. El servidor solo los envía si tiene la cuenta de Apple configurada.
// Sin esa cuenta, el teléfono puede quedar apuntado y el chat sigue igual.
import { api } from '../lib/connection'
import { authHeaders, nativeToken } from './session'

let hint = ''

export function iosPushHint(): string {
  return hint
}

async function rememberDevice(token: string | null): Promise<void> {
  try {
    if (token) localStorage.setItem('hb-apns', token)
    else localStorage.removeItem('hb-apns')
  } catch { /* sin almacenamiento */ }
}

export async function setIosNotify(on: boolean): Promise<boolean> {
  hint = ''

  const { PushNotifications } = await import('@capacitor/push-notifications')

  if (!on) {
    const token = localStorage.getItem('hb-apns')

    if (token && nativeToken()) {
      await fetch(api('/api/push/apns/off'), {
        method: 'POST',
        headers: authHeaders({ 'content-type': 'application/json' }),
        body: JSON.stringify({ token })
      }).catch(() => undefined)
    }

    await rememberDevice(null)
    await PushNotifications.removeAllListeners().catch(() => undefined)

    return false
  }

  let permission: { receive: string }

  try {
    permission = await PushNotifications.requestPermissions()
  } catch {
    hint = 'Este iPhone todavía no puede mostrar avisos con la app cerrada. Hace falta la cuenta de desarrollador de Apple. El chat funciona igual.'

    return false
  }

  if (permission.receive !== 'granted') {
    hint = 'El iPhone no ha dejado mostrar avisos. Puedes permitirlo en Ajustes del iPhone, hermesBot, Notificaciones.'

    return false
  }

  const registered = await new Promise<string>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('tiempo')), 12000)

    void PushNotifications.addListener('registration', token => {
      window.clearTimeout(timer)
      resolve(token.value)
    })
    void PushNotifications.addListener('registrationError', error => {
      window.clearTimeout(timer)
      reject(new Error(error.error || 'registro'))
    })
    void PushNotifications.register().catch(reject)
  }).catch(() => '')

  if (!registered) {
    hint = 'Los avisos con la app cerrada necesitan la cuenta de desarrollador de Apple (la de 99 €). Con la cuenta gratuita la app se instala, y el chat funciona, pero Apple no entrega esos avisos.'

    return false
  }

  const res = await fetch(api('/api/push/apns'), {
    method: 'POST',
    headers: authHeaders({ 'content-type': 'application/json' }),
    body: JSON.stringify({ token: registered })
  }).catch(() => null)
  const body = await res?.json().catch(() => ({})) as { ok?: boolean; configured?: boolean }

  if (!res?.ok || !body.ok) {
    hint = 'No pude apuntar este iPhone en el servidor.'

    return false
  }

  await rememberDevice(registered)
  hint = body.configured
    ? 'Este iPhone recibirá un aviso cuando el bot termine o pida algo y no estés en la app.'
    : 'Este iPhone ya está apuntado. Los avisos llegarán cuando el servidor tenga la cuenta de Apple configurada. Hasta entonces el chat funciona igual.'

  return true
}

/** Al abrir la app, vuelve a apuntar el iPhone si el aviso ya estaba encendido. No pregunta otra vez. */
export async function refreshIosPush(): Promise<void> {
  let token = ''

  try { token = localStorage.getItem('hb-apns') || '' } catch { return }

  if (!token || !nativeToken()) return

  await fetch(api('/api/push/apns'), {
    method: 'POST',
    headers: authHeaders({ 'content-type': 'application/json' }),
    body: JSON.stringify({ token })
  }).catch(() => undefined)
}

/** Al pulsar un aviso, abre el bot del que habla. */
export async function listenIosPush(openBot: (id: string) => void): Promise<void> {
  const { PushNotifications } = await import('@capacitor/push-notifications')

  await PushNotifications.addListener('pushNotificationActionPerformed', action => {
    const data = action.notification.data as { botId?: string } | undefined

    if (data?.botId) openBot(data.botId)
  })
}
