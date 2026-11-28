import { app, BrowserWindow, ipcMain, shell } from 'electron'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

import { DesktopHost } from './host.ts'
import { isEngineId } from './engine-id.ts'
import { createEngines } from './engines/index.ts'
import { Ipc, parseCommand } from './ipc.ts'

app.setName('hermesBot')

const devUrl = process.env.ELECTRON_RENDERER_URL
let host: DesktopHost | undefined
let win: BrowserWindow | undefined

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
    const forced = isEngineId(process.env.HERMESBOT_ENGINE) ? process.env.HERMESBOT_ENGINE : undefined

    host = new DesktopHost({
      dataDir: app.getPath('userData'),
      engines: createEngines(),
      engineId: forced
    })
    ipcMain.on(Ipc.snapshot, event => {
      event.returnValue = host?.snapshot() ?? null
    })
    ipcMain.on(Ipc.command, (_event, raw: unknown) => {
      const cmd = parseCommand(raw)

      if (cmd) host?.handle(cmd)
    })
    createWindow()
    await host.init()
  })

  app.on('window-all-closed', () => app.quit())
}
