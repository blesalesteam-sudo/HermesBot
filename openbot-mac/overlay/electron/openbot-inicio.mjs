// OpenBot (Mac): la ventana abre el servidor de Railway sin preguntar (la dirección guardada, o la de openbot-config.mjs).
// Mientras carga enseña una pantalla local con el logo (openbot-cargando.html) en una capa (WebContentsView) POR ENCIMA de la
// ventana principal, que carga la web remota por debajo; la capa se quita cuando la web ha pintado contenido de verdad (si no,
// al llegar la cabecera del HTML remoto Chromium tira la pantalla de carga y la ventana queda en blanco hasta que pinta la web).
// Si falla, la capa enseña un aviso con «Reintentar» y «Cambiar servidor…». Solo ese menú pide una dirección: se comprueba con el mismo código de la base (server-probe) y se guarda.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { probeServer } from "./server-probe.mjs";
import { URL_POR_DEFECTO } from "./openbot-config.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
export const EJEMPLO = "https://tu-openbot.up.railway.app";
export const ARCHIVO = "openbot-servidor.json";
export const CARGANDO = path.join(AQUI, "openbot-cargando.html");
/** Lo que se espera a que el servidor conteste antes de dar el aviso de error. */
export const ESPERA_MS = 25_000;
export const ACCION = "openbot-accion://";
/** Cada cuánto se mira si la web ya ha pintado. */
export const SONDEO_MS = 150;
/** Se ejecuta en la web: hay contenido visible (texto o imagen/icono/campo dentro de #root) y ya ha habido dos fotogramas. */
export const PINTADA = `(() => { const b = document.body; if (!b) return false;
  if (!(b.innerText.trim().length > 0 || b.querySelector("#root img, #root svg, #root input, #root canvas, #root video"))) return false;
  return new Promise((listo) => { const t = setTimeout(() => listo(true), 300); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); listo(true); })); }); })()`;
/** La dirección que se abre sin guardada. OPENBOT_URL_POR_DEFECTO solo existe para las pruebas con un servidor falso. */
export const direccionPorDefecto = (env = process.env) => env.OPENBOT_URL_POR_DEFECTO || URL_POR_DEFECTO;
/** Lo que abre la ventana: la dirección guardada manda; si no hay, la de siempre. */
export const direccionInicial = (dirDatos, env = process.env) => leerDireccion(dirDatos)?.origin ?? direccionPorDefecto(env);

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
 * @param {{ app, BrowserWindow, ipcMain, session, dir: () => string, icon: string, ventana: () => (import("electron").BrowserWindow | null), abrir: (origin: string, nombre: string) => void, crear: () => void, esperaMs?: number, log?: (line: string) => void }} deps
 *   `abrir` guarda el servidor en la base y deja creada la ventana principal SIN navegar; la carga la hace este archivo.
 */
export function createOpenBotInicio({ app, BrowserWindow, ipcMain, session, dir, icon, ventana: principal, crear, WebContentsView, fondo = () => "#fcfcfc", abrir, esperaMs = ESPERA_MS, log = () => {} }) {
  const fetchImpl = (...args) => session.defaultSession.fetch(...args);
  let ventana = null, destino = null, turno = 0, temporizador = null, sondeo = null, abierto = false, capa = null;
  const enlazadas = new WeakSet();

  /** Quita la capa de carga de la ventana principal (la web ya pinta, o la ventana se cierra). */
  const quitarCapa = () => {
    clearInterval(sondeo); sondeo = null;
    const c = capa; capa = null;
    if (!c) return;
    for (const e of c.eventos) c.win.removeListener(e, c.ajustar);
    try { if (!c.win.isDestroyed()) c.win.contentView.removeChildView(c.vista); } catch {}
    try { c.vista.webContents.close(); } catch {}
  };
  /** Pone (o reutiliza) la capa de carga sobre `win`, del tamaño de su contenido, y le carga la pantalla de carga o de error. */
  const cubrir = (win, hash = "") => {
    if (capa && capa.win !== win) quitarCapa();
    if (!capa) {
      const vista = new WebContentsView({ webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false } });
      vista.setBackgroundColor(fondo());
      const ajustar = () => { if (win.isDestroyed()) return; const [width, height] = win.getContentSize(); vista.setBounds({ x: 0, y: 0, width, height }); };
      const eventos = ["resize", "enter-full-screen", "leave-full-screen"];
      for (const e of eventos) win.on(e, ajustar);
      ajustar(); win.contentView.addChildView(vista);
      capa = { win, vista, ajustar, eventos };
      const wc = vista.webContents;
      wc.setWindowOpenHandler(() => ({ action: "deny" }));
      // Los botones de la pantalla de carga piden su acción navegando a openbot-accion://…; aquí se atienden y no se va a ningún sitio.
      wc.on("will-navigate", (evento, url) => {
        evento.preventDefault();
        if (!url.startsWith(ACCION)) return;
        const accion = url.slice(ACCION.length).replace(/\/$/, "");
        if (accion === "reintentar" && destino) navegar(destino);
        else if (accion === "cambiar") mostrar();
      });
      win.once("closed", () => { if (capa?.win === win) quitarCapa(); });
    }
    void capa.vista.webContents.loadFile(CARGANDO, hash ? { hash } : undefined).catch(() => {});
  };

  const mostrar = () => {
    if (ventana && !ventana.isDestroyed()) { ventana.webContents.send("openbot:modo"); ventana.show(); ventana.focus(); return; }
    ventana = new BrowserWindow({ width: 520, height: 400, resizable: false, minimizable: false, maximizable: false, fullscreenable: false, title: "OpenBot", icon, backgroundColor: "#000000",
      webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, preload: path.join(AQUI, "openbot-inicio-preload.cjs") } });
    const esta = ventana;
    esta.removeMenu?.();
    esta.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    esta.webContents.on("will-navigate", (evento) => evento.preventDefault());
    esta.on("closed", () => { if (ventana === esta) ventana = null; if (BrowserWindow.getAllWindows().length === 0) app.quit(); });
    void esta.loadFile(path.join(AQUI, "openbot-inicio.html"));
  };
  const deEstaVentana = (evento) => Boolean(ventana && !ventana.isDestroyed() && evento.sender === ventana.webContents);
  const mismoOrigen = (url) => { try { return Boolean(destino) && new URL(url).origin === new URL(destino).origin; } catch { return false; } };

  /** Los botones de la pantalla de carga piden su acción navegando a openbot-accion://…; aquí se atienden y no se va a ningún sitio. */
  const enlazar = (win) => {
    if (enlazadas.has(win)) return;
    enlazadas.add(win);
    const wc = win.webContents;
    // El servidor contestó: se mira cada poco si la web ya pinta. Un 5xx (Railway despertando, servicio caído) es un fallo.
    wc.on("did-navigate", (_evento, url, codigo) => {
      if (abierto || !mismoOrigen(url)) return;
      if (codigo >= 500) return error(win);
      sondear(win);
    });
    win.on("closed", () => { clearTimeout(temporizador); clearInterval(sondeo); });
  };

  /** Mira cada SONDEO_MS si la web tiene contenido visible; cuando lo tiene, quita la capa de carga y para el tope de espera. */
  function sondear(win) {
    clearInterval(sondeo);
    const mio = turno; let ocupado = false;
    sondeo = setInterval(async () => {
      if (mio !== turno || win.isDestroyed()) return clearInterval(sondeo);
      if (ocupado) return;
      ocupado = true;
      const pintada = await win.webContents.executeJavaScript(PINTADA, true).catch(() => false);
      ocupado = false;
      if (!pintada || mio !== turno || win.isDestroyed()) return;
      abierto = true; clearTimeout(temporizador); quitarCapa();
    }, SONDEO_MS);
  }

  function error(win) {
    turno++; clearTimeout(temporizador); clearInterval(sondeo); abierto = false;
    if (win.isDestroyed()) return;
    let sitio = ""; try { sitio = new URL(destino).host; } catch {}
    log(`inicio: ${sitio} no contesta`);
    cubrir(win, `error=1&sitio=${encodeURIComponent(sitio)}`);
  }

  /** Pone la pantalla de carga encima y pide la web por debajo; la capa se queda hasta que la web pinta (o hasta el tope: aviso de error). */
  function navegar(origin) {
    const win = principal();
    if (!win || win.isDestroyed()) return;
    destino = origin; abierto = false; clearTimeout(temporizador); clearInterval(sondeo);
    const mio = ++turno;
    enlazar(win);
    cubrir(win);
    temporizador = setTimeout(() => { if (mio === turno && !abierto) error(win); }, esperaMs);
    void win.loadURL(origin).catch(() => {});
  }
  const entrar = (origin, nombre) => { abrir(origin, nombre); navegar(origin); };

  ipcMain.handle("openbot:estado", (evento) => {
    if (!deEstaVentana(evento)) return null;
    return { modo: "cambiar", direccion: direccionInicial(dir()), ejemplo: EJEMPLO };
  });
  ipcMain.handle("openbot:probar", async (evento, texto) => {
    if (!deEstaVentana(evento) || typeof texto !== "string") return { ok: false, mensaje: TEXTO_GENERICO };
    const resultado = await comprobarYGuardar({ texto, fetch: fetchImpl, dir: dir() }).catch((error) => { log(`inicio: ${error?.message ?? error}`); return { ok: false, mensaje: TEXTO_GENERICO }; });
    if (resultado.ok) { const esta = ventana; entrar(resultado.origin, resultado.nombre); esta?.close(); return { ok: true }; }
    return resultado;
  });

  return {
    /** Al arrancar: abre la dirección guardada, o la de por defecto, sin preguntar. */
    start() { entrar(direccionInicial(dir()), "OpenBot"); },
    /** La dirección de OpenBot que abre la ventana (nunca un servidor local). */
    origen: () => destino ?? direccionInicial(dir()),
    /** Abre la web (por defecto la de siempre) con la pantalla de carga encima: para cualquier ruta de la base que navegue la ventana. */
    abrirWeb(origin) { navegar(origin ?? this.origen()); },
    /**
     * Dock / Aplicaciones (activate), segunda instancia y enlaces: si la ventana principal está viva se muestra y se enfoca (aunque esté
     * oculta o minimizada); si se cerró, se crea otra y se abre OpenBot con la pantalla de carga encima. Cuenta SOLO la ventana principal:
     * las auxiliares ocultas (paneles del navegador, «Cambiar servidor…») no impiden reabrir ni se enseñan por error.
     */
    reabrir() {
      let win = principal();
      if (!win || win.isDestroyed()) {
        crear(); win = principal();
        if (!win || win.isDestroyed()) return false;
        navegar(this.origen());
        return true;
      }
      if (win.isMinimized()) win.restore();
      win.show(); win.focus();
      return true;
    },
    /** `OpenBot > Cambiar servidor…` */
    change() { mostrar(); },
    /** Lo llama el did-fail-load de la base: si es la web que se está abriendo, enseña el aviso y la base no hace nada más. */
    fallo(url, codigo, descripcion) {
      const win = principal();
      if (!win || win.isDestroyed() || !mismoOrigen(url)) return false;
      log(`inicio: no carga (${descripcion ?? codigo})`);
      error(win);
      return true;
    },
  };
}
