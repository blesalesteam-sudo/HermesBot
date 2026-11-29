import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'

import type { ServerEvent, Snapshot } from '../../web/shared/protocol.ts'
import { Ipc, parseCommand } from './ipc.ts'

contextBridge.exposeInMainWorld('hermesDesktop', {
  send(cmd: unknown) {
    const parsed = parseCommand(cmd)

    if (parsed) ipcRenderer.send(Ipc.command, parsed)
  },
  onEvent(handler: (ev: ServerEvent) => void) {
    const listener = (_event: IpcRendererEvent, ev: ServerEvent) => handler(ev)

    ipcRenderer.on(Ipc.event, listener)

    return () => ipcRenderer.removeListener(Ipc.event, listener)
  },
  snapshot(): Snapshot {
    return ipcRenderer.sendSync(Ipc.snapshot) as Snapshot
  },
  serverBase(): string {
    const value = ipcRenderer.sendSync(Ipc.serverBase)

    return typeof value === 'string' ? value : ''
  },
  serverConnect(input: { url: string; username: string; password: string }) {
    return ipcRenderer.invoke(Ipc.serverConnect, input) as Promise<{ ok: true } | { ok: false; error: string }>
  },
  serverDisconnect() {
    return ipcRenderer.invoke(Ipc.serverDisconnect) as Promise<void>
  }
})
