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
const ARCHIVO_SERVIDOR = "openbot-servidor.json";

let electron = null;
try { electron = createRequire(import.meta.url)("electron"); } catch {}
const motivoSalto =
  process.env.OPENBOT_SALTAR_HUMO === "1" ? "OPENBOT_SALTAR_HUMO=1" :
  process.platform !== "linux" ? "solo en Linux (xvfb)" :
  spawnSync("which", ["xvfb-run"]).status !== 0 ? "falta xvfb-run (apt install xvfb)" :
  !electron || !existsSync(electron) ? "falta el binario de Electron (npm ci, o node node_modules/electron/install.js)" : null;

test("la pantalla de inicio ofrece «Reintentar» y «Cambiar servidor…» en español", () => {
  const html = leer(path.join(AQUI, "..", "overlay", "electron", "openbot-inicio.html"));
  for (const frase of ["Reintentar", "Cambiar servidor", "<html lang=\"es\""]) assert.ok(html.includes(frase), frase);
  assert.match(html, /<title>OpenBot<\/title>/);
});

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const temporal = (p) => mkdtempSync(path.join(tmpdir(), p));

/** Servidor falso de OpenBot: descriptor, una página con título OpenBot y cookie con Max-Age, y un window.open externo. */
async function servidorFalso() {
  const visitas = [], rutas = [];
  const servidor = createServer((req, res) => {
    rutas.push(req.url);
    if (req.url === "/.well-known/openmausbot/environment") {
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ environmentId: "servidor-falso", label: "OpenBot de prueba", version: "0.0.0" }));
    }
    if (req.url === "/") {
      visitas.push({ cookie: req.headers.cookie ?? null });
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "set-cookie": "sesion=abc123; Max-Age=86400; Path=/; HttpOnly" });
      return res.end(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>OpenBot</title></head><body><h1>OpenBot falso</h1>
        <script>setTimeout(() => window.open("https://enlace-externo.invalid/ruta?x=1"), 700)</script></body></html>`);
    }
    res.writeHead(404).end();
  });
  await new Promise((r) => servidor.listen(0, "127.0.0.1", r));
  const { port } = servidor.address();
  return { origin: `http://127.0.0.1:${port}`, port, visitas, rutas, cerrar: () => new Promise((r) => { servidor.close(r); servidor.closeAllConnections(); }) };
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
function lanzar({ arbol, userData, home }) {
  const eventos = [], salida = [];
  const hijo = spawn("xvfb-run", ["-a", "-s", "-screen 0 1280x800x24 -nolisten tcp", electron, "--no-sandbox", "--disable-gpu", `--user-data-dir=${userData}`, "-r", HOOK, arbol],
    { stdio: ["pipe", "pipe", "pipe"], env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, ".config"), XDG_CACHE_HOME: path.join(home, ".cache") }, detached: true });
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

  await t.test("sin dirección guardada abre la pantalla de inicio, titulada OpenBot, sin servidor ni puertos ni ~/.openmausbot", async () => {
    const userData = dato("ud-vacio"), home = casa();
    const app = lanzar({ arbol, userData, home });
    try {
      const cargada = await app.esperar((e) => e.ev === "cargada", "la pantalla de inicio");
      assert.match(cargada.url, /^file:.*\/electron\/openbot-inicio\.html$/);
      assert.equal(cargada.titulo, "OpenBot");
      assert.equal(cargada.ventana, "OpenBot");
      await dormir(2_500); // margen para que la base arranque lo que fuera a arrancar
      assert.equal(app.eventos.filter((e) => e.ev === "ventana").length, 1, "una sola ventana");
      const { procesos, escuchando } = escuchaDeElectron(app.hijo.pid);
      assert.ok(procesos > 0, "se encontraron los procesos de Electron");
      assert.deepEqual(escuchando, [], "la app no escucha en ningún puerto");
      assert.equal(existsSync(path.join(home, ".openmausbot")), false, "no se crea ~/.openmausbot");
      assert.equal(existsSync(path.join(userData, ARCHIVO_SERVIDOR)), false, "no se guarda ninguna dirección");
    } finally { const r = await app.salir().catch((e) => { app.matar(); throw e; }); assert.equal(r.codigo, 0); }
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
      assert.deepEqual([...new Set(app.eventos.filter((e) => e.ev === "cargada").map((e) => e.url))], [`${servidor.origin}/`], "la ventana no se mueve de la página del servidor");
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

  await t.test("con la dirección guardada caída vuelve a la pantalla de inicio (el aviso con «Reintentar») y no borra la dirección", async () => {
    const caido = await servidorFalso(); const origin = caido.origin; await caido.cerrar();
    const d = dato("ud-caida"); writeFileSync(path.join(d, ARCHIVO_SERVIDOR), JSON.stringify({ origin }));
    const app = lanzar({ arbol, userData: d, home: casa() });
    try {
      const cargada = await app.esperar((e) => e.ev === "cargada", "la pantalla de inicio");
      assert.match(cargada.url, /openbot-inicio\.html$/);
      assert.equal(JSON.parse(readFileSync(path.join(d, ARCHIVO_SERVIDOR), "utf8")).origin, origin, "la dirección se conserva");
    } finally { await app.salir().catch((e) => { app.matar(); throw e; }); }
  });
});
