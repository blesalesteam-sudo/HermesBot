const electron = require("electron");
const { app, shell, BrowserWindow } = electron;
const out = (o) => process.stdout.write("@@" + JSON.stringify({ ...o, t: Date.now() }) + "\n");
// OPENBOT_HUMO_EMPAQUETADO=1: la app cree que va empaquetada (como en el .dmg), para que corra el arranque de verdad.
if (process.env.OPENBOT_HUMO_EMPAQUETADO === "1") Object.defineProperty(app, "isPackaged", { value: true, configurable: true });
// OPENBOT_HUMO_LLAVERO=colgado|denegado: lo que hace el llavero del Mac (esperar la contraseña, o dar error al pulsar Denegar).
// Cada llamada se anota: la app no debería hacer ninguna.
if (process.env.OPENBOT_HUMO_LLAVERO) {
  const modo = process.env.OPENBOT_HUMO_LLAVERO, real = electron.safeStorage;
  const via = (nombre) => (...args) => { out({ ev: "llavero", nombre }); return modo === "colgado" ? new Promise(() => {}) : Promise.reject(new Error("denegado")); };
  for (const k of Object.keys(real).concat(Object.getOwnPropertyNames(Object.getPrototypeOf(real) ?? {}))) if (/Async$|Available/.test(k)) try { real[k] = via(k); } catch {}
}
shell.openExternal = async (url) => { out({ ev: "externo", url }); };
out({ ev: "hook", ud: app.getPath("userData") });
app.on("browser-window-created", (_, w) => { out({ ev: "ventana" }); w.webContents.on("did-finish-load", () => {
  // «cargada» sale al instante; «texto» es lo que se veía en la página de esa dirección (puede llegar tarde si la ventana ya cambió).
  out({ ev: "cargada", url: w.webContents.getURL(), titulo: w.webContents.getTitle(), ventana: w.getTitle(), n: BrowserWindow.getAllWindows().length, fondo: w.getBackgroundColor() });
  // «captura»: cuántos píxeles de la ventana difieren del fondo; si hay logo y rueda de carga, no son pocos.
  if (/^file:/.test(w.webContents.getURL())) w.webContents.capturePage().then((img) => {
    const { width, height } = img.getSize(), b = img.toBitmap(); let distintos = 0;
    for (let i = 4; i < b.length; i += 4) if (b[i] !== b[0] || b[i + 1] !== b[1] || b[i + 2] !== b[2]) distintos++;
    out({ ev: "captura", url: w.webContents.getURL(), ancho: width, alto: height, distintos, total: width * height });
  }, () => {});
  w.webContents.executeJavaScript("({ href: location.href, texto: document.body ? document.body.innerText : '' })").then((r) => out({ ev: "texto", ...r }), () => {});
}); });
process.stdin.on("data", (d) => {
  if (String(d).includes("salir")) app.quit();
  // «clic:ID» pulsa el botón con ese id en la ventana principal (la que no es la de «Cambiar servidor»).
  const m = /clic:(\w+)/.exec(String(d));
  if (m) for (const w of BrowserWindow.getAllWindows()) w.webContents.executeJavaScript(`document.getElementById(${JSON.stringify(m[1])})?.click()`).catch(() => {});
});
