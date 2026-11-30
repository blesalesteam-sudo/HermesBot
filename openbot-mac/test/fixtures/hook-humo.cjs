const electron = require("electron");
const { app, shell, BrowserWindow, desktopCapturer, screen, webContents } = electron;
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
app.on("browser-window-created", () => out({ ev: "ventana" }));
// Vale para la ventana y para la capa de carga (un WebContentsView encima de la ventana principal, que no es otra ventana).
app.on("web-contents-created", (_, wc) => {
  const ventana = () => BrowserWindow.fromWebContents(wc) ?? BrowserWindow.getAllWindows()[0];
  wc.on("destroyed", () => out({ ev: "destruida", url: wc.isDestroyed() ? "" : wc.getURL() }));
  // did-navigate-in-page: la capa de carga pasa a «error» cambiando solo el #hash.
  const aviso = () => {
    const w = ventana(); if (!w) return;
    // «cargada» sale al instante; «texto» es lo que se veía en la página de esa dirección (puede llegar tarde si la ventana ya cambió).
    out({ ev: "cargada", url: wc.getURL(), titulo: wc.getTitle(), ventana: w.getTitle(), n: BrowserWindow.getAllWindows().length, fondo: w.getBackgroundColor() });
    // «captura»: cuántos píxeles de la ventana difieren del fondo; si hay logo y rueda de carga, no son pocos.
    if (/^file:/.test(wc.getURL())) wc.capturePage().then((img) => {
      const { width, height } = img.getSize(), b = img.toBitmap(); let distintos = 0;
      for (let i = 4; i < b.length; i += 4) if (b[i] !== b[0] || b[i + 1] !== b[1] || b[i + 2] !== b[2]) distintos++;
      out({ ev: "captura", url: wc.getURL(), ancho: width, alto: height, distintos, total: width * height });
    }, () => {});
    wc.executeJavaScript("({ href: location.href, texto: document.body ? document.body.innerText : '' })").then((r) => out({ ev: "texto", ...r }), () => {});
  };
  wc.on("did-finish-load", aviso);
  wc.on("did-navigate-in-page", (_e, url, principal) => { if (principal && /^file:/.test(url)) aviso(); });
});
// OPENBOT_HUMO_FOTOGRAMAS=1: cada ~100 ms una captura de la PANTALLA (lo que ve la persona, capa de carga incluida) y cuántos
// píxeles de la ventana principal difieren de su esquina; si salen casi ninguno, el fotograma está en blanco (liso).
if (process.env.OPENBOT_HUMO_FOTOGRAMAS === "1") app.whenReady().then(async () => {
  const { width, height } = screen.getPrimaryDisplay().size;
  for (;;) {
    await new Promise((r) => setTimeout(r, 100));
    const w = BrowserWindow.getAllWindows()[0]; if (!w || w.isDestroyed() || !w.isVisible()) continue;
    const fuentes = await desktopCapturer.getSources({ types: ["screen"], thumbnailSize: { width, height } }).catch(() => []);
    const img = fuentes[0]?.thumbnail; if (!img || img.isEmpty()) continue;
    const b = img.toBitmap(), r = w.getBounds(), x0 = Math.max(0, r.x), y0 = Math.max(0, r.y), x1 = Math.min(width, r.x + r.width), y1 = Math.min(height, r.y + r.height);
    const ref = (y0 * width + x0) * 4; let distintos = 0;
    for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) { const i = (y * width + x) * 4; if (b[i] !== b[ref] || b[i + 1] !== b[ref + 1] || b[i + 2] !== b[ref + 2]) distintos++; }
    out({ ev: "fotograma", distintos, ancho: x1 - x0, alto: y1 - y0 });
  }
});
process.stdin.on("data", (d) => {
  if (String(d).includes("salir")) app.quit();
  // «clic:ID» pulsa el botón con ese id en la ventana principal (la que no es la de «Cambiar servidor»).
  const m = /clic:(\w+)/.exec(String(d));
  if (m) for (const w of webContents.getAllWebContents()) w.executeJavaScript(`document.getElementById(${JSON.stringify(m[1])})?.click()`).catch(() => {});
});
