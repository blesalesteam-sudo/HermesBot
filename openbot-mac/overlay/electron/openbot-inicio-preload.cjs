// Puente mínimo de la pantalla «Cambiar servidor…» de OpenBot: solo dos llamadas, las valida main.
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("openbotInicio", {
  estado: () => ipcRenderer.invoke("openbot:estado"),
  probar: (texto) => ipcRenderer.invoke("openbot:probar", String(texto)),
  alCambiarModo: (callback) => ipcRenderer.on("openbot:modo", () => callback()),
});
