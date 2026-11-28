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
  }
})
