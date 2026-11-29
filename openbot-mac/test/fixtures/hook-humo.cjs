const { app, shell, BrowserWindow } = require("electron");
const out = (o) => process.stdout.write("@@" + JSON.stringify(o) + "\n");
shell.openExternal = async (url) => { out({ ev: "externo", url }); };
out({ ev: "hook", ud: app.getPath("userData") });
app.on("browser-window-created", (_, w) => { out({ ev: "ventana" }); w.webContents.on("did-finish-load", () => out({ ev: "cargada", url: w.webContents.getURL(), titulo: w.webContents.getTitle(), ventana: w.getTitle(), n: BrowserWindow.getAllWindows().length })); });
process.stdin.on("data", (d) => { if (String(d).includes("salir")) app.quit(); });
