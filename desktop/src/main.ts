import { app, BrowserWindow, ipcMain, Notification, protocol, safeStorage, shell } from 'electron'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

import { DesktopHost } from './host.ts'
import { isEngineId } from './engine-id.ts'
import { createEngines } from './engines/index.ts'
import { Ipc, parseCommand } from './ipc.ts'
import { shouldNotify } from './notify.ts'
import { resolveInside } from './safe-files.ts'
import { startServerLink, type ServerLink } from './server-link.ts'
import { clearSavedServer, normalizeServerUrl, readSavedServer, writeSavedServer } from './server-session.ts'

protocol.registerSchemesAsPrivileged([{
  scheme: 'hermesbot',
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true }
}])

app.setName('hermesBot')

const devUrl = process.env.ELECTRON_RENDERER_URL
let host: DesktopHost | undefined
let win: BrowserWindow | undefined
let link: ServerLink | undefined
let serverCookie = ''

function seal(plain: string): { sealed: string; safe: boolean } {
  if (safeStorage.isEncryptionAvailable()) {
    return { sealed: safeStorage.encryptString(plain).toString('base64'), safe: true }
  }

  return { sealed: Buffer.from(plain, 'utf8').toString('base64'), safe: false }
}

function openSeal(sealed: string, safe: boolean): string {
  const bytes = Buffer.from(sealed, 'base64')

  return safe ? safeStorage.decryptString(bytes) : bytes.toString('utf8')
}

async function restoreServer(dir: string) {
  const saved = readSavedServer(dir)

  if (!saved) return

  try {
    serverCookie = openSeal(saved.sealed, saved.safe)
    link = await startServerLink(saved.url, serverCookie)
  } catch {
    serverCookie = ''
    link = undefined
    clearSavedServer(dir)
  }
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1200,
    height: 820,
    minWidth: 860,
    minHeight: 600,
    title: 'hermesBot',
    backgroundColor: '#121212',
    show: false,
    webPreferences: {
      preload: join(here, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  })

  win = window
  window.webContents.on('preload-error', (_event, path, error) => {
    console.error('[hermesbot] no pude cargar el puente de la ventana', path, error)
  })
  host?.setSink(ev => {
    if (!window.isDestroyed()) window.webContents.send(Ipc.event, ev)

    if (ev.t === 'msg' && ev.msg.role === 'assistant' && !ev.msg.streaming && ev.msg.text.trim() && shouldNotify(window.isFocused(), window.isVisible())) {
      const note = new Notification({ title: 'hermesBot', body: ev.msg.text.replace(/\s+/g, ' ').slice(0, 180) })

      note.on('click', () => { if (!window.isDestroyed()) { window.show(); window.focus() } })
      note.show()
    }
  })

  window.once('ready-to-show', () => window.show())
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) void shell.openExternal(url)

    return { action: 'deny' }
  })
  window.webContents.on('will-navigate', (event, url) => {
    if (devUrl && url.startsWith(devUrl)) return

    if (url.startsWith('file:')) return

    event.preventDefault()
  })

  if (devUrl) void window.loadURL(devUrl)
  else void window.loadFile(join(here, '../renderer-dist/index.html'))
}

const locked = app.requestSingleInstanceLock()

if (!locked) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!win) return

    if (win.isMinimized()) win.restore()

    win.focus()
  })

  void app.whenReady().then(async () => {
    const dataDir = app.getPath('userData')
    const forced = isEngineId(process.env.HERMESBOT_ENGINE) ? process.env.HERMESBOT_ENGINE : undefined

    host = new DesktopHost({
      dataDir,
      engines: createEngines(),
      engineId: forced
    })
    protocol.handle('hermesbot', async (request) => {
      const file = resolveInside(dataDir, new URL(request.url).pathname)

      if (!file) return new Response('No', { status: 403 })

      return new Response(readFileSync(file))
    })
    ipcMain.on(Ipc.snapshot, event => {
      event.returnValue = host?.snapshot() ?? null
    })
    ipcMain.on(Ipc.serverBase, event => {
      event.returnValue = link?.base ?? ''
    })
    ipcMain.on(Ipc.command, (_event, raw: unknown) => {
      const cmd = parseCommand(raw)

      if (cmd) host?.handle(cmd)
    })
    ipcMain.handle(Ipc.serverConnect, async (_event, raw: { url?: string; username?: string; password?: string }) => {
      const url = normalizeServerUrl(String(raw?.url ?? ''))
      const username = String(raw?.username ?? '').trim()
      const password = String(raw?.password ?? '')

      if (!url || !username || !password) return { ok: false, error: 'Faltan la dirección, el usuario o la contraseña.' }

      try {
        const res = await fetch(`${url}/api/login`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ username, password })
        })

        if (!res.ok) return { ok: false, error: res.status === 429 ? 'Demasiados intentos. Espera un minuto.' : 'Usuario o contraseña incorrectos.' }

        const cookie = (res.headers.getSetCookie?.() ?? []).map(item => item.split(';')[0]).filter(Boolean).join('; ')

        if (!cookie) return { ok: false, error: 'El servidor no abrió sesión.' }

        await link?.close()
        serverCookie = cookie
        link = await startServerLink(url, cookie)
        writeSavedServer(dataDir, { url, username, ...seal(cookie) })

        return { ok: true }
      } catch {
        return { ok: false, error: 'No pude llegar a esa dirección.' }
      }
    })
    ipcMain.handle(Ipc.serverDisconnect, async () => {
      await link?.close()
      link = undefined
      serverCookie = ''
      clearSavedServer(dataDir)
    })
    await restoreServer(dataDir)
    createWindow()
    await host.init()
  })

  app.on('window-all-closed', () => app.quit())
}
