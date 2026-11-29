// OpenBot (Mac): la ventana abre el servidor de Railway. Aquí se pide la dirección la primera vez, se comprueba con el
// mismo código de la base (server-probe, server-address, saved-server), se guarda y se puede cambiar desde el menú.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { probeServer } from "./server-probe.mjs";
import { serverAnswers } from "./saved-server.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
export const EJEMPLO = "https://tu-openbot.up.railway.app";
export const ARCHIVO = "openbot-servidor.json";

/** Frases cortas en español para cada problema que puede devolver probeServer / parseServerInput. */
const TEXTOS = Object.freeze({
  empty: "Escribe la dirección de tu OpenBot.",
  codeOnly: "Eso parece un código, no una dirección. Escribe la dirección de tu OpenBot.",
  emailCode: "Eso es un código de correo, no una dirección.",
  oldCode: "Eso es un código antiguo, no una dirección.",
  scriptKey: "Eso es una clave, no una dirección. No la pegues aquí.",
  notACode: "Esa dirección no vale. Revisa que esté completa.",
  publicHttp: "Esa dirección no es segura. Usa una que empiece por https://",
  phoneLink: "Eso es un enlace de otra app. Escribe la dirección de tu OpenBot.",
  notAnAddress: "Esa dirección no vale. Prueba con algo como " + EJEMPLO,
  unreachable: "No llega a esa dirección. Mira la conexión y que el servidor esté encendido.",
  dns: "No encuentro esa dirección. Revisa que esté bien escrita.",
  certificate: "El certificado de esa dirección no es de fiar, así que no entro.",
  notMausBot: "Ahí no hay un OpenBot. Revisa la dirección.",
  desktopApp: "Eso es otra app de escritorio, no el servidor de OpenBot.",
  desktopAppTailnet: "Eso es otra app de escritorio, no el servidor de OpenBot.",
  loopback: "Esa dirección es de este Mac y aquí no hay ningún servidor de OpenBot.",
  localNetwork: "El Mac no deja llegar a la red local. Actívalo en Ajustes del Sistema > Privacidad y seguridad > Red local.",
  tailscaleOff: "Tailscale está apagado en este Mac.",
  otherTailnet: "Esa dirección es de otra red de Tailscale.",
  tailnetBlocked: "El Mac no deja llegar a esa red. Mira Ajustes del Sistema > Privacidad y seguridad > Red local.",
  tailnetSilent: "Nadie contesta en esa dirección. Mira que el servidor esté encendido.",
});
export const TEXTO_GENERICO = "No he podido comprobar esa dirección. Prueba otra vez.";
export const textoDeProblema = (problema) => TEXTOS[problema] ?? TEXTO_GENERICO;

/** La dirección guardada en la carpeta de datos, o null. Solo se fía de un origen http(s) bien formado. */
export function leerDireccion(dir) {
  try {
    const { origin } = JSON.parse(fs.readFileSync(path.join(dir, ARCHIVO), "utf8"));
    const url = new URL(origin);
    return url.protocol === "https:" || url.protocol === "http:" ? { origin: url.origin } : null;
  } catch {
    return null;
  }
}

export function guardarDireccion(dir, origin) {
  fs.mkdirSync(dir, { recursive: true });
  const destino = path.join(dir, ARCHIVO), tmp = `${destino}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify({ origin }) + "\n", { mode: 0o600 });
  fs.renameSync(tmp, destino);
}

/** Comprueba lo escrito: `{ ok: true, origin, nombre }` (y lo guarda), o `{ ok: false, mensaje }` sin guardar nada. */
export async function comprobarYGuardar({ texto, fetch: fetchImpl, dir, probe = probeServer }) {
  const hallado = await probe({ address: texto, fetch: fetchImpl });
  if (hallado.outcome !== "found") return { ok: false, mensaje: textoDeProblema(hallado.problem) };
  guardarDireccion(dir, hallado.origin);
  return { ok: true, origin: hallado.origin, nombre: "OpenBot" };
}

/**
 * @param {{ app, BrowserWindow, ipcMain, session, dir: () => string, icon: string, abrir: (origin: string, nombre: string) => void, log?: (line: string) => void }} deps
 */
export function createOpenBotInicio({ app, BrowserWindow, ipcMain, session, dir, icon, abrir, log = () => {} }) {
  const fetchImpl = (...args) => session.defaultSession.fetch(...args);
  let ventana = null, modo = "primera";

  const mostrar = (nuevoModo) => {
    modo = nuevoModo;
    if (ventana && !ventana.isDestroyed()) { ventana.webContents.send("openbot:modo"); ventana.show(); ventana.focus(); return; }
    ventana = new BrowserWindow({ width: 520, height: 480, resizable: false, minimizable: false, maximizable: false, fullscreenable: false, title: "OpenBot", icon, backgroundColor: "#000000",
      webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, preload: path.join(AQUI, "openbot-inicio-preload.cjs") } });
    const esta = ventana;
    esta.removeMenu?.();
    esta.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    esta.webContents.on("will-navigate", (evento) => evento.preventDefault());
    esta.on("closed", () => { if (ventana === esta) ventana = null; if (BrowserWindow.getAllWindows().length === 0) app.quit(); });
    void esta.loadFile(path.join(AQUI, "openbot-inicio.html"));
  };
  const deEstaVentana = (evento) => Boolean(ventana && !ventana.isDestroyed() && evento.sender === ventana.webContents);

  ipcMain.handle("openbot:estado", (evento) => {
    if (!deEstaVentana(evento)) return null;
    const guardada = leerDireccion(dir());
    return { modo, direccion: guardada?.origin ?? "", ejemplo: EJEMPLO };
  });
  ipcMain.handle("openbot:probar", async (evento, texto) => {
    if (!deEstaVentana(evento) || typeof texto !== "string") return { ok: false, mensaje: TEXTO_GENERICO };
    const resultado = await comprobarYGuardar({ texto, fetch: fetchImpl, dir: dir() }).catch((error) => { log(`inicio: ${error?.message ?? error}`); return { ok: false, mensaje: TEXTO_GENERICO }; });
    if (resultado.ok) { const esta = ventana; abrir(resultado.origin, resultado.nombre); esta?.close(); return { ok: true }; }
    return resultado;
  });
  ipcMain.handle("openbot:reintentar", async (evento) => {
    if (!deEstaVentana(evento)) return { ok: false };
    const guardada = leerDireccion(dir());
    if (!guardada || !(await serverAnswers(guardada.origin, fetchImpl))) return { ok: false };
    const esta = ventana; abrir(guardada.origin, "OpenBot"); esta?.close();
    return { ok: true };
  });

  return {
    /** Al arrancar: la dirección guardada si contesta; si no contesta, el aviso; si no hay, la pantalla de inicio. */
    async start() {
      const guardada = leerDireccion(dir());
      if (!guardada) return mostrar("primera");
      if (await serverAnswers(guardada.origin, fetchImpl)) return abrir(guardada.origin, "OpenBot");
      log(`inicio: ${new URL(guardada.origin).host} no contesta`);
      return mostrar("caido");
    },
    /** `OpenBot > Cambiar servidor…` */
    change() { mostrar("cambiar"); },
  };
}
