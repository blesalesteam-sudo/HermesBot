// Puente mínimo de la pantalla de inicio de OpenBot: solo tres llamadas, todas las valida main.
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("openbotInicio", {
  estado: () => ipcRenderer.invoke("openbot:estado"),
  probar: (texto) => ipcRenderer.invoke("openbot:probar", String(texto)),
  reintentar: () => ipcRenderer.invoke("openbot:reintentar"),
  alCambiarModo: (callback) => ipcRenderer.on("openbot:modo", () => callback()),
});
