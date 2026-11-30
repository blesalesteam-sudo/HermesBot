// Simula macOS de forma acotada sobre el hook de humo, en Linux: la app NO se cierra sola al cerrar la última ventana
// (app.quit se bloquea salvo orden explícita «salir», que es Cmd+Q), y por stdin se pueden dar órdenes:
//   cerrar    cierra la ventana principal (botón rojo / Cmd+W)      activar   emite «activate» como hace macOS al pulsar el Dock
//   estado    anota las ventanas que hay (visible, minimizada, título)  ocultar  oculta la ventana principal
//   aux       crea una ventana auxiliar OCULTA (como la de «parking» de los paneles del navegador)
const { app, BrowserWindow } = require("electron");
const out = (o) => process.stdout.write("@@" + JSON.stringify({ ...o, t: Date.now() }) + "\n");
let salirDeVerdad = false;
const quitReal = app.quit.bind(app);
app.quit = () => { if (salirDeVerdad) return quitReal(); out({ ev: "quit-bloqueado" }); };
const principal = () => BrowserWindow.getAllWindows().find((w) => !w.isDestroyed() && w.__aux !== true && !/Cambiar|inicio/.test(w.getTitle() + "") ) ?? BrowserWindow.getAllWindows()[0];
process.stdin.on("data", (d) => {
  const s = String(d);
  if (s.includes("salir")) salirDeVerdad = true;
  if (s.includes("cerrar")) { const w = BrowserWindow.getAllWindows().find((x) => !x.__aux); if (w) w.close(); }
  if (s.includes("ocultar")) { const w = BrowserWindow.getAllWindows().find((x) => !x.__aux); if (w) w.hide(); }
  if (s.includes("minimizar")) { const w = BrowserWindow.getAllWindows().find((x) => !x.__aux); if (w) w.minimize(); }
  if (s.includes("aux")) { const w = new BrowserWindow({ show: false, width: 200, height: 200 }); w.__aux = true; }
  if (s.includes("activar")) app.emit("activate", {}, false);
  if (s.includes("estado")) out({ ev: "estado", ventanas: BrowserWindow.getAllWindows().map((w) => ({ id: w.id, aux: w.__aux === true, visible: w.isVisible(), minimizada: w.isMinimized(), titulo: w.getTitle(), url: w.webContents.getURL(), hijos: w.contentView.children.length })) });
});
require("./hook-humo.cjs");
