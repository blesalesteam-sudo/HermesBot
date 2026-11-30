// Prueba de humo: el Electron de la base, con los parches, bajo xvfb, contra un servidor falso de OpenBot.
// Lenta (varios arranques de Electron, ~1 min). Para saltarla: OPENBOT_SALTAR_HUMO=1 node --test "test/*.test.mjs"
// Se salta sola, diciendo por qué, si falta `xvfb-run`, el binario de Electron (npm ci lo baja) o si no es Linux.
// No abre ningún puerto de depuración: el hook (fixtures/hook-humo.cjs) habla por stdout/stdin.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { arbolParcheado, leer } from "./ayuda.mjs";

const AQUI = import.meta.dirname;
const HOOK = path.join(AQUI, "fixtures", "hook-humo.cjs");
const HOOK_MAC = path.join(AQUI, "fixtures", "hook-mac.cjs"); // hook-humo + macOS acotado (no se cierra al cerrar la última ventana; cerrar/activar/estado por stdin)
const ARCHIVO_SERVIDOR = "openbot-servidor.json";

let electron = null;
try { electron = createRequire(import.meta.url)("electron"); } catch {}
const motivoSalto =
  process.env.OPENBOT_SALTAR_HUMO === "1" ? "OPENBOT_SALTAR_HUMO=1" :
  process.platform !== "linux" ? "solo en Linux (xvfb)" :
  spawnSync("which", ["xvfb-run"]).status !== 0 ? "falta xvfb-run (apt install xvfb)" :
  !electron || !existsSync(electron) ? "falta el binario de Electron (npm ci, o node node_modules/electron/install.js)" : null;

test("la pantalla de «Cambiar servidor…» y la de carga/error están en español", () => {
  const inicio = leer(path.join(AQUI, "..", "overlay", "electron", "openbot-inicio.html"));
  for (const frase of ["Cambiar servidor", "<html lang=\"es\""]) assert.ok(inicio.includes(frase), frase);
  const carga = leer(path.join(AQUI, "..", "overlay", "electron", "openbot-cargando.html"));
  for (const frase of ["Reintentar", "Cambiar servidor…", "No se puede conectar con OpenBot", "Cargando OpenBot", "<html lang=\"es\""]) assert.ok(carga.includes(frase), frase);
  assert.match(carga, /<title>OpenBot<\/title>/);
});

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const temporal = (p) => mkdtempSync(path.join(tmpdir(), p));

/** Servidor falso de OpenBot: descriptor, una página con título OpenBot y cookie con Max-Age, y un window.open externo. */
async function servidorFalso({ retardo = 0 } = {}) {
  const visitas = [], rutas = [];
  const servidor = createServer((req, res) => {
    rutas.push(req.url);
    if (req.url === "/.well-known/openmausbot/environment") {
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ environmentId: "servidor-falso", label: "OpenBot de prueba", version: "0.0.0" }));
    }
    if (req.url === "/") {
      if (retardo) return setTimeout(() => responder(req, res), retardo);
      responder(req, res);
      return;
    }
    res.writeHead(404).end();
  });
  const responder = (req, res) => {
    {
      visitas.push({ cookie: req.headers.cookie ?? null });
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "set-cookie": "sesion=abc123; Max-Age=86400; Path=/; HttpOnly" });
      return res.end(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>OpenBot</title></head><body><h1>OpenBot falso</h1>
        <script>setTimeout(() => window.open("https://enlace-externo.invalid/ruta?x=1"), 700)</script></body></html>`);
    }
  };
  await new Promise((r) => servidor.listen(0, "127.0.0.1", r));
  const { port } = servidor.address();
  return { origin: `http://127.0.0.1:${port}`, port, visitas, rutas, cerrar: () => new Promise((r) => { servidor.close(r); servidor.closeAllConnections(); }) };
}

/** Servidor falso como el de verdad: el HTML es solo `<div id="root">` vacío y un JS que tarda `jsMs` en llegar y pinta. */
async function servidorVacio({ jsMs = 3_000, estado = 200 } = {}) {
  const rutas = [];
  const servidor = createServer((req, res) => {
    rutas.push({ url: req.url, t: Date.now() });
    if (req.url === "/") {
      res.writeHead(estado, { "content-type": "text/html; charset=utf-8" });
      return res.end(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>OpenBot</title></head><body><div id="root"></div><script src="/app.js"></script></body></html>`);
    }
    if (req.url === "/app.js") return setTimeout(() => { res.writeHead(200, { "content-type": "text/javascript" }); res.end('document.getElementById("root").innerHTML = "<h1 style=\\"font:48px sans-serif\\">OpenBot falso ya pinta</h1>"'); }, jsMs);
    res.writeHead(404).end();
  });
  await new Promise((r) => servidor.listen(0, "127.0.0.1", r));
  return { origin: `http://127.0.0.1:${servidor.address().port}`, rutas, cerrar: () => new Promise((r) => { servidor.close(r); servidor.closeAllConnections(); }) };
}

/** Sockets TCP en escucha de los procesos de Electron (no de Xvfb) colgados de `raiz`. */
function escuchaDeElectron(raiz) {
  const pids = readdirSync("/proc").filter((n) => /^\d+$/.test(n)).map(Number);
  const padre = new Map();
  for (const pid of pids) { try { padre.set(pid, Number(readFileSync(`/proc/${pid}/stat`, "utf8").replace(/^.*\) \S /, "").split(" ")[0])); } catch {} }
  const desciende = (pid) => { for (let p = pid, n = 0; p > 1 && n < 20; p = padre.get(p), n++) if (p === raiz) return true; return false; };
  const delElectron = pids.filter((pid) => desciende(pid) && (() => { try { return readFileSync(`/proc/${pid}/cmdline`, "utf8").includes(electron); } catch { return false; } })());
  const escuchando = new Set();
  for (const f of ["/proc/net/tcp", "/proc/net/tcp6"]) {
    for (const l of readFileSync(f, "utf8").split("\n").slice(1)) { const c = l.trim().split(/\s+/); if (c[3] === "0A") escuchando.add(c[9]); }
  }
  const halladas = [];
  for (const pid of delElectron) {
    try { for (const fd of readdirSync(`/proc/${pid}/fd`)) { const m = /^socket:\[(\d+)\]$/.exec(readlinkSync(`/proc/${pid}/fd/${fd}`)); if (m && escuchando.has(m[1])) halladas.push({ pid, inodo: m[1] }); } } catch {}
  }
  return { procesos: delElectron.length, escuchando: halladas };
}

/** Arranca la app y devuelve los eventos del hook. `salir()` cierra con gracia (así Chromium vuelca las cookies a disco). */
function lanzar({ arbol, userData, home, porDefecto, env = {}, hook = HOOK }) {
  const eventos = [], salida = [];
  const hijo = spawn("xvfb-run", ["-a", "-s", "-screen 0 1280x800x24 -nolisten tcp", electron, "--no-sandbox", "--disable-gpu", `--user-data-dir=${userData}`, "-r", hook, arbol],
    { stdio: ["pipe", "pipe", "pipe"], env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, ".config"), XDG_CACHE_HOME: path.join(home, ".cache"), ...(porDefecto ? { OPENBOT_URL_POR_DEFECTO: porDefecto } : {}), ...env }, detached: true });
  let resto = "";
  hijo.stdout.on("data", (d) => {
    resto += d;
    for (let i = resto.indexOf("\n"); i >= 0; i = resto.indexOf("\n")) {
      const linea = resto.slice(0, i); resto = resto.slice(i + 1);
      if (linea.startsWith("@@")) eventos.push(JSON.parse(linea.slice(2))); else salida.push(linea);
    }
  });
  hijo.stderr.on("data", (d) => salida.push(String(d)));
  const salio = new Promise((r) => hijo.once("exit", (codigo, senal) => r({ codigo, senal })));
  const matar = () => { try { process.kill(-hijo.pid, "SIGKILL"); } catch {} };
  return {
    hijo, eventos, salida,
    async esperar(predicado, descripcion, ms = 45_000) {
      const limite = Date.now() + ms;
      for (;;) {
        const hallado = eventos.find(predicado);
        if (hallado) return hallado;
        if (Date.now() > limite) { matar(); throw new Error(`Se esperaba ${descripcion}. Eventos: ${JSON.stringify(eventos)}\nSalida: ${salida.filter((l) => !/dbus|gpu|ERROR:/.test(l)).slice(-15).join("\n")}`); }
        await dormir(100);
      }
    },
    async salir() {
      hijo.stdin.write("salir\n");
      const r = await Promise.race([salio, dormir(20_000).then(() => null)]);
      if (!r) { matar(); await salio; throw new Error("La app no cerró con gracia en 20 s."); }
      matar();
      return r;
    },
    matar,
    clic: (id) => hijo.stdin.write(`clic:${id}\n`),
    orden: (o) => hijo.stdin.write(`${o}\n`),
    /** Las ventanas que hay ahora, según el hook-mac. */
    async ventanas() { const n = eventos.length; hijo.stdin.write("estado\n"); return (await this.esperar((e) => e.ev === "estado" && eventos.indexOf(e) >= n, "el estado de las ventanas", 10_000)).ventanas; },
  };
}

const opciones = { skip: motivoSalto ?? false, timeout: 150_000 };

test(`humo con xvfb contra un servidor falso${motivoSalto ? ` (SALTADA: ${motivoSalto})` : ""}`, opciones, async (t) => {
  const arbol = await arbolParcheado();
  const servidor = await servidorFalso();
  const raiz = temporal("openbot-humo-");
  const dato = (n) => { const d = path.join(raiz, n); mkdirSync(d, { recursive: true }); return d; };
  const casas = [];
  const casa = () => { const h = dato(`home-${casas.length}`); casas.push(h); return h; };
  t.after(async () => { await servidor.cerrar(); rmSync(raiz, { recursive: true, force: true }); });

  await t.test("sin dirección guardada abre la de por defecto: primero la pantalla de carga (logo, nombre, indicador), luego la web; sin puertos ni ~/.openmausbot", async () => {
    const lento = await servidorFalso({ retardo: 1_800 });
    const userData = dato("ud-vacio"), home = casa();
    const app = lanzar({ arbol, userData, home, porDefecto: lento.origin });
    try {
      const carga = await app.esperar((e) => e.ev === "cargada" && /electron\/openbot-cargando\.html$/.test(e.url), "la pantalla de carga");
      assert.equal(carga.titulo, "OpenBot");
      assert.equal(carga.ventana, "OpenBot");
      const captura = await app.esperar((e) => e.ev === "captura" && /electron\/openbot-cargando\.html$/.test(e.url), "una captura de la pantalla de carga");
      assert.ok(captura.distintos > captura.total * 0.005, `se ve algo más que el fondo liso (logo, nombre, indicador): ${captura.distintos}/${captura.total}`);
      assert.match(carga.fondo, /^#(fcfcfc|121212)$/i, "el fondo de la ventana es el de la web, sin flash blanco");
      assert.equal(app.eventos.some((e) => e.ev === "cargada" && e.url.startsWith(lento.origin)), false, "la web aún no ha contestado");
      const web = await app.esperar((e) => e.ev === "cargada" && e.url.startsWith(lento.origin), "la web de por defecto");
      assert.equal(web.url, `${lento.origin}/`);
      assert.ok(app.eventos.indexOf(carga) < app.eventos.indexOf(web), "la carga se ve antes que la web");
      await dormir(2_500); // margen para que la base arranque lo que fuera a arrancar
      assert.equal(app.eventos.filter((e) => e.ev === "ventana").length, 1, "una sola ventana, sin preguntar nada");
      assert.equal(app.eventos.some((e) => e.ev === "cargada" && e.url.includes("openbot-inicio")), false, "no sale la pantalla de dirección");
      const { procesos, escuchando } = escuchaDeElectron(app.hijo.pid);
      assert.ok(procesos > 0, "se encontraron los procesos de Electron");
      assert.deepEqual(escuchando, [], "la app no escucha en ningún puerto");
      assert.equal(existsSync(path.join(home, ".openmausbot")), false, "no se crea ~/.openmausbot");
      assert.equal(existsSync(path.join(userData, ARCHIVO_SERVIDOR)), false, "la de por defecto no se guarda como elegida");
    } finally { await lento.cerrar(); const r = await app.salir().catch((e) => { app.matar(); throw e; }); assert.equal(r.codigo, 0); }
  });

  await t.test("la pantalla de carga se queda hasta que la web pinta: ningún fotograma en blanco entre la carga y la web (HTML vacío y JS que tarda 3 s)", async () => {
    const vacio = await servidorVacio({ jsMs: 3_000 });
    const app = lanzar({ arbol, userData: dato("ud-vacio-spa"), home: casa(), porDefecto: vacio.origin, env: { OPENBOT_HUMO_FOTOGRAMAS: "1" } });
    try {
      await app.esperar((e) => e.ev === "cargada" && /openbot-cargando\.html$/.test(e.url), "la pantalla de carga");
      // En el CI la petición de «/» llega un poco después de la pantalla de carga.
      let html;
      for (let i = 0; i < 200 && !html; i += 1) {
        html = vacio.rutas.find((r) => r.url === "/");
        if (!html) await dormir(50);
      }
      assert.ok(html, `el servidor no recibió «/». Rutas: ${JSON.stringify(vacio.rutas)}`);
      const quitada = await app.esperar((e) => e.ev === "destruida" && e.t >= html.t, "que se quite la capa de carga", 20_000);
      await dormir(1_000);
      const js = vacio.rutas.find((r) => r.url === "/app.js");
      assert.ok(js, "la web pidió su JS");
      const fotogramas = app.eventos.filter((e) => e.ev === "fotograma");
      const primero = fotogramas.findIndex((e) => e.distintos > 50);
      assert.ok(primero >= 0, `se vio la pantalla de carga (${fotogramas.length} fotogramas)`);
      const despues = fotogramas.slice(primero);
      const blancos = despues.filter((e) => e.distintos <= 50);
      assert.deepEqual(blancos, [], `fotogramas en blanco tras la primera pantalla: ${blancos.length} de ${despues.length}`);
      assert.ok(despues.length > 30, `se midió durante todo el tiempo: ${despues.length} fotogramas`);
      // La capa sigue ahí mientras la web no pinta: se quita después de que llegue el JS (3 s), no al llegar el HTML.
      assert.ok(quitada.t - html.t > 2_000, `la capa se quedó puesta tras el HTML: ${quitada.t - html.t} ms`);
      assert.ok(quitada.t - html.t < 6_000, `y se quita al pintar la web: ${quitada.t - html.t} ms`);
      console.log(`    fotogramas: ${despues.length}, en blanco: ${blancos.length}, capa quitada ${quitada.t - html.t} ms tras el HTML`);
    } finally { await vacio.cerrar(); const r = await app.salir().catch((e) => { app.matar(); throw e; }); assert.equal(r.codigo, 0); }
  });

  await t.test("si la web contesta con un 503, la capa pasa a «No se puede conectar con OpenBot» y se queda", async () => {
    const roto = await servidorVacio({ estado: 503 });
    const app = lanzar({ arbol, userData: dato("ud-503"), home: casa(), porDefecto: roto.origin, env: { OPENBOT_HUMO_FOTOGRAMAS: "1" } });
    try {
      await app.esperar((e) => e.ev === "cargada" && /openbot-cargando\.html#error/.test(e.url), "el aviso de error");
      const visto = await app.esperar((e) => e.ev === "texto" && /#error/.test(e.href), "el texto del aviso");
      assert.match(visto.texto, /No se puede conectar con OpenBot/);
      await dormir(1_200);
      assert.equal(app.eventos.some((e) => e.ev === "destruida" && /openbot-cargando/.test(e.url)), false, "el aviso no se quita solo");
      const fin = app.eventos.filter((e) => e.ev === "fotograma").slice(-5);
      assert.ok(fin.length > 0 && fin.every((e) => e.distintos > 50), "el aviso se ve en pantalla");
    } finally { await roto.cerrar(); const r = await app.salir().catch((e) => { app.matar(); throw e; }); assert.equal(r.codigo, 0); }
  });

  await t.test("empaquetada, con el llavero esperando la contraseña (o denegado) y un servidor lento: la pantalla de carga sale en menos de 2 s y no se toca el llavero", async () => {
    for (const llavero of ["colgado", "denegado"]) {
      const lento = await servidorFalso({ retardo: 5_000 });
      const app = lanzar({ arbol, userData: dato(`ud-llavero-${llavero}`), home: casa(), porDefecto: lento.origin, env: { OPENBOT_HUMO_EMPAQUETADO: "1", OPENBOT_HUMO_LLAVERO: llavero } });
      try {
        const arranque = await app.esperar((e) => e.ev === "hook", "el arranque de la app");
        const ventana = await app.esperar((e) => e.ev === "ventana", `la primera ventana (llavero ${llavero})`, 10_000);
        const carga = await app.esperar((e) => e.ev === "cargada" && /electron\/openbot-cargando\.html$/.test(e.url), `la pantalla de carga (llavero ${llavero})`, 10_000);
        console.log(`    [${llavero}] primera ventana ${ventana.t - arranque.t} ms, pantalla de carga ${carga.t - arranque.t} ms (servidor tarda 5000 ms)`);
        assert.ok(carga.t - arranque.t < 2_000, `la pantalla de carga tarda ${carga.t - arranque.t} ms (máximo 2000)`);
        assert.ok(!app.eventos.some((e) => e.ev === "cargada" && e.url.startsWith(lento.origin)), "sale antes de que conteste la web");
        const web = await app.esperar((e) => e.ev === "cargada" && e.url.startsWith(lento.origin), "la web, tras sus 5 s", 20_000);
        assert.ok(web.t - carga.t > 3_000, "la pantalla de carga se quedó puesta mientras el servidor tardaba");
        assert.deepEqual(app.eventos.filter((e) => e.ev === "llavero"), [], "ni una llamada a safeStorage / llavero");
        assert.equal(app.eventos.filter((e) => e.ev === "ventana").length, 1);
        assert.ok(lento.rutas.every((r) => r === "/" || r === "/favicon.ico"), `solo pide la web: ${JSON.stringify(lento.rutas)}`);
      } finally { await lento.cerrar(); const r = await app.salir().catch((e) => { app.matar(); throw e; }); assert.equal(r.codigo, 0); }
    }
  });

  const userData = dato("ud-guardada");
  writeFileSync(path.join(userData, ARCHIVO_SERVIDOR), JSON.stringify({ origin: servidor.origin }) + "\n");

  await t.test("con dirección guardada abre la URL de prueba (título OpenBot) y desvía el enlace externo al navegador", async () => {
    const home = casa();
    const app = lanzar({ arbol, userData, home });
    try {
      const cargada = await app.esperar((e) => e.ev === "cargada" && e.url.startsWith(servidor.origin), "la página del servidor falso");
      assert.equal(cargada.url, `${servidor.origin}/`);
      assert.equal(cargada.titulo, "OpenBot");
      assert.equal(app.eventos.some((e) => e.ev === "cargada" && e.url.includes("openbot-inicio")), false, "no pasa por la pantalla de inicio");
      const externo = await app.esperar((e) => e.ev === "externo", "shell.openExternal por el window.open");
      assert.equal(externo.url, "https://enlace-externo.invalid/ruta?x=1");
      await dormir(1_500);
      assert.equal(app.eventos.filter((e) => e.ev === "ventana").length, 1, "el enlace no abre otra ventana");
      assert.equal(app.eventos.filter((e) => e.ev === "externo").length, 1);
      assert.deepEqual([...new Set(app.eventos.filter((e) => e.ev === "cargada").map((e) => e.url.replace(/^file:.*\//, "")))].sort(), ["openbot-cargando.html", `${servidor.origin}/`].sort(), "solo la pantalla de carga y la página del servidor");
      assert.deepEqual(escuchaDeElectron(app.hijo.pid).escuchando, [], "ni puertos propios");
      assert.equal(existsSync(path.join(home, ".openmausbot")), false);
      assert.equal(servidor.visitas[0].cookie, null, "primera visita sin cookie");
    } finally { const r = await app.salir().catch((e) => { app.matar(); throw e; }); assert.equal(r.codigo, 0); }
  });

  await t.test("la cookie con Max-Age sigue ahí tras cerrar y volver a abrir con la misma carpeta de datos", async () => {
    const app = lanzar({ arbol, userData, home: casa() });
    try {
      await app.esperar((e) => e.ev === "cargada" && e.url.startsWith(servidor.origin), "la página del servidor falso");
      assert.ok(servidor.visitas.length >= 2, "hubo una segunda visita");
      assert.match(servidor.visitas.at(-1).cookie ?? "", /sesion=abc123/, `cookie enviada al reabrir: ${JSON.stringify(servidor.visitas)}`);
    } finally { await app.salir().catch((e) => { app.matar(); throw e; }); }
  });

  await t.test("con otra carpeta de datos no hay sesión (la cookie es de la carpeta, no global)", async () => {
    const app = lanzar({ arbol, userData: (() => { const d = dato("ud-otra"); writeFileSync(path.join(d, ARCHIVO_SERVIDOR), JSON.stringify({ origin: servidor.origin })); return d; })(), home: casa() });
    try {
      const antes = servidor.visitas.length;
      await app.esperar((e) => e.ev === "cargada" && e.url.startsWith(servidor.origin), "la página del servidor falso");
      assert.equal(servidor.visitas[antes].cookie, null);
    } finally { await app.salir().catch((e) => { app.matar(); throw e; }); }
  });

  await t.test("con la web caída sale «No se puede conectar con OpenBot» con Reintentar y Cambiar servidor…, y no borra la dirección", async () => {
    const caido = await servidorFalso(); const origin = caido.origin; await caido.cerrar();
    const d = dato("ud-caida"); writeFileSync(path.join(d, ARCHIVO_SERVIDOR), JSON.stringify({ origin }));
    const app = lanzar({ arbol, userData: d, home: casa() });
    try {
      const fallo = await app.esperar((e) => e.ev === "cargada" && /openbot-cargando\.html#error/.test(e.url), "el aviso de error");
      const visto = await app.esperar((e) => e.ev === "texto" && /#error/.test(e.href), "el texto del aviso");
      assert.match(visto.texto, /No se puede conectar con OpenBot/);
      assert.match(visto.texto, /Reintentar/);
      assert.match(visto.texto, /Cambiar servidor…/);
      assert.equal(JSON.parse(readFileSync(path.join(d, ARCHIVO_SERVIDOR), "utf8")).origin, origin, "la dirección se conserva");
      const antes = app.eventos.length;
      app.clic("reintentar");
      // Con el servidor caído el rechazo es instantáneo: la pantalla de carga puede no llegar a verse y el aviso vuelve enseguida.
      await app.esperar((e) => e.ev === "cargada" && /openbot-cargando\.html/.test(e.url) && app.eventos.indexOf(e) >= antes, "la capa de carga otra vez tras Reintentar");
      await app.esperar((e) => e.ev === "cargada" && /^http:/.test(e.url) && app.eventos.indexOf(e) >= antes, "otro intento de abrir la web tras Reintentar");
      await app.esperar((e) => e.ev === "texto" && /#error/.test(e.href) && /No se puede conectar/.test(e.texto) && app.eventos.indexOf(e) >= antes, "el aviso de error otra vez (sigue caído)");
      app.clic("cambiar");
      const cambiar = await app.esperar((e) => e.ev === "cargada" && /openbot-inicio\.html$/.test(e.url), "la pantalla «Cambiar servidor»");
      assert.match((await app.esperar((e) => e.ev === "texto" && /openbot-inicio\.html$/.test(e.href), "el texto de Cambiar servidor")).texto, /Cambiar servidor/);
      assert.equal(app.eventos.filter((e) => e.ev === "ventana").length, 2, "la principal y la de Cambiar servidor");
    } finally { await app.salir().catch((e) => { app.matar(); throw e; }); }
  });

  await t.test("con la dirección guardada caída y por defecto distinta: manda la guardada (no se abre la de por defecto)", async () => {
    const vivo = await servidorFalso();
    const caido = await servidorFalso(); const origin = caido.origin; await caido.cerrar();
    const d = dato("ud-manda"); writeFileSync(path.join(d, ARCHIVO_SERVIDOR), JSON.stringify({ origin }));
    const app = lanzar({ arbol, userData: d, home: casa(), porDefecto: vivo.origin });
    try {
      await app.esperar((e) => e.ev === "cargada" && /#error/.test(e.url), "el aviso de la guardada");
      assert.equal(vivo.rutas.length, 0, "no se ha pedido nada a la de por defecto");
    } finally { await app.salir().catch((e) => { app.matar(); throw e; }); await vivo.cerrar(); }
  });
  // Reabrir desde el Dock / Aplicaciones tras cerrar la ventana (macOS no cierra la app al cerrar la última ventana y emite «activate»).
  // hook-mac.cjs lo simula en Linux: bloquea app.quit() salvo la orden «salir» (Cmd+Q) y emite activate por stdin.
  const principales = (ventanas) => ventanas.filter((w) => !w.aux && w.visible);
  const esCarga = (e) => e.ev === "cargada" && /electron\/openbot-cargando\.html$/.test(e.url);
  /** Tras `desde` eventos: se ve la capa de carga (con píxeles) y después la web. */
  async function capaYWeb(app, desde, origin, que) {
    const carga = await app.esperar((e) => esCarga(e) && app.eventos.indexOf(e) >= desde, `la capa de carga ${que}`);
    const captura = await app.esperar((e) => e.ev === "captura" && /openbot-cargando\.html$/.test(e.url) && app.eventos.indexOf(e) >= desde, `una captura de la capa ${que}`);
    assert.ok(captura.distintos > captura.total * 0.005, `se ve el logo y la rueda ${que}: ${captura.distintos}/${captura.total}`);
    const web = await app.esperar((e) => e.ev === "cargada" && e.url.startsWith(origin) && app.eventos.indexOf(e) >= desde, `la web ${que}`);
    assert.ok(app.eventos.indexOf(carga) < app.eventos.indexOf(web), `la capa sale antes que la web ${que}`);
  }
  const abierta = async (app, origin) => { await app.esperar((e) => e.ev === "cargada" && e.url.startsWith(origin), "la web la primera vez"); await dormir(2_500); };

  for (const [nombre, aux] of [["cerrar la ventana y activar (Dock)", false], ["lo mismo con una ventana auxiliar OCULTA viva (parking de paneles, «Cambiar servidor…»)", true]]) {
    await t.test(`reabrir: ${nombre} → una sola ventana principal visible, con la capa de carga y luego la web`, async () => {
      const lento = await servidorFalso({ retardo: 1_200 });
      const app = lanzar({ arbol, userData: dato(`ud-dock-${aux}`), home: casa(), porDefecto: lento.origin, hook: HOOK_MAC });
      try {
        await abierta(app, lento.origin);
        assert.equal(principales(await app.ventanas()).length, 1);
        if (aux) { app.orden("aux"); await dormir(300); }
        app.orden("cerrar"); await dormir(1_000);
        assert.deepEqual(principales(await app.ventanas()), [], "cerrada: no queda ventana visible");
        const desde = app.eventos.length;
        app.orden("activar");
        await capaYWeb(app, desde, lento.origin, "tras activar");
        const ventanas = await app.ventanas();
        assert.equal(principales(ventanas).length, 1, `exactamente una ventana principal visible: ${JSON.stringify(ventanas)}`);
        assert.equal(ventanas.filter((w) => w.aux && w.visible).length, 0, "la auxiliar oculta sigue oculta");
        if (!aux) assert.equal(app.eventos.some((e) => e.ev === "quit-bloqueado"), true, "al cerrar la última ventana la app seguía viva (como en macOS)");
        // Activar con la ventana ya abierta no crea otra.
        const n = app.eventos.filter((e) => e.ev === "ventana").length;
        app.orden("activar"); await dormir(1_500);
        assert.equal(app.eventos.filter((e) => e.ev === "ventana").length, n, "activar con la ventana abierta no abre otra");
      } finally { await lento.cerrar(); await app.salir().catch((e) => { app.matar(); throw e; }); }
    });
  }

  await t.test("reabrir: ventana principal oculta o minimizada + activar → se muestra la misma, sin crear otra", async () => {
    const vivo = await servidorFalso();
    const app = lanzar({ arbol, userData: dato("ud-dock-oculta"), home: casa(), porDefecto: vivo.origin, hook: HOOK_MAC });
    try {
      await abierta(app, vivo.origin);
      const n = app.eventos.filter((e) => e.ev === "ventana").length;
      app.orden("ocultar"); await dormir(500);
      assert.equal(principales(await app.ventanas()).length, 0, "oculta");
      app.orden("activar"); await dormir(1_000);
      assert.equal(principales(await app.ventanas()).length, 1, "activar la muestra");
      app.orden("minimizar"); await dormir(500);
      app.orden("activar"); await dormir(1_000);
      const v = await app.ventanas();
      assert.equal(v.filter((w) => !w.aux && w.minimizada).length, 0, "ya no está minimizada");
      assert.equal(principales(v).length, 1);
      assert.equal(app.eventos.filter((e) => e.ev === "ventana").length, n, "sigue siendo la misma ventana");
    } finally { await vivo.cerrar(); await app.salir().catch((e) => { app.matar(); throw e; }); }
  });

  await t.test("reabrir: segunda instancia (abrir la app otra vez con la misma carpeta de datos) tras cerrar la ventana, con una auxiliar oculta", async () => {
    const lento = await servidorFalso({ retardo: 1_200 });
    const ud = dato("ud-segunda"), home = casa();
    const app = lanzar({ arbol, userData: ud, home, porDefecto: lento.origin, hook: HOOK_MAC });
    let otra = null;
    try {
      await abierta(app, lento.origin);
      app.orden("aux"); await dormir(300); app.orden("cerrar"); await dormir(1_000);
      assert.deepEqual(principales(await app.ventanas()), []);
      const desde = app.eventos.length;
      otra = spawn("xvfb-run", ["-a", "-s", "-screen 0 1280x800x24 -nolisten tcp", electron, "--no-sandbox", "--disable-gpu", `--user-data-dir=${ud}`, arbol],
        { stdio: "ignore", detached: true, env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, ".config"), OPENBOT_URL_POR_DEFECTO: lento.origin, OPENBOT_HUMO_EMPAQUETADO: "1" } });
      await capaYWeb(app, desde, lento.origin, "tras la segunda instancia");
      const ventanas = await app.ventanas();
      assert.equal(principales(ventanas).length, 1, `una sola ventana principal visible: ${JSON.stringify(ventanas)}`);
      assert.equal(ventanas.filter((w) => w.aux && w.visible).length, 0, "la auxiliar no se enseña");
    } finally { try { process.kill(-otra?.pid, "SIGKILL"); } catch {} await lento.cerrar(); await app.salir().catch((e) => { app.matar(); throw e; }); }
  });

  await t.test("reabrir: Cmd+Q y volver a abrir la app → sale la ventana con la capa de carga y luego la web", async () => {
    const lento = await servidorFalso({ retardo: 1_200 });
    const ud = dato("ud-cmdq"), home = casa();
    const primera = lanzar({ arbol, userData: ud, home, porDefecto: lento.origin, hook: HOOK_MAC });
    await abierta(primera, lento.origin);
    primera.orden("cerrar"); await dormir(800);
    const r = await primera.salir().catch((e) => { primera.matar(); throw e; });
    assert.equal(r.codigo, 0, "Cmd+Q cierra del todo");
    const segunda = lanzar({ arbol, userData: ud, home, porDefecto: lento.origin, hook: HOOK_MAC });
    try {
      await capaYWeb(segunda, 0, lento.origin, "tras volver a abrir");
      await dormir(2_000);
      assert.equal(principales(await segunda.ventanas()).length, 1);
    } finally { await lento.cerrar(); await segunda.salir().catch((e) => { segunda.matar(); throw e; }); }
  });
});
