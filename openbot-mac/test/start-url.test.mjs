// La validación y el guardado de la dirección (D3), con un `fetch` falso. Reutiliza `probeServer` de la base (árbol parcheado).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { arbolParcheado } from "./ayuda.mjs";

const arbol = await arbolParcheado();
const cargar = (f) => import(pathToFileURL(path.join(arbol, "electron", f)).href);
const inicio = await cargar("openbot-inicio.mjs");
const { CONNECT_PROBLEM_KEYS } = await cargar("server-probe.mjs");
const { comprobarYGuardar, leerDireccion, textoDeProblema, ARCHIVO, TEXTO_GENERICO } = inicio;

const descriptor = (cuerpo = { environmentId: "env-1", label: "OpenBot de prueba", version: "1.0.0" }) => async (url) => {
  assert.match(String(url), /\/\.well-known\/openmausbot\/environment$/, "solo se pregunta por el descriptor");
  return new Response(JSON.stringify(cuerpo), { status: 200, headers: { "content-type": "application/json" } });
};
const sinLlamadas = () => { const f = async () => { f.llamadas++; throw new TypeError("fetch failed"); }; f.llamadas = 0; return f; };
const carpeta = () => mkdtempSync(path.join(tmpdir(), "openbot-url-"));
const conCarpeta = async (fn) => { const dir = carpeta(); try { await fn(dir); } finally { rmSync(dir, { recursive: true, force: true }); } };
const ESPANOL = /[áéíóúñ¿¡]|\b(dirección|esa|eso|no|el|la|un|una|con|de|en|que|escribe|revisa|prueba|mira)\b/i;
const INGLES = /\b(the|is not|cannot|could not|server|invalid|failed|error|please)\b/i;

test("https válido con descriptor: se acepta y se guarda en la carpeta de datos", () => conCarpeta(async (dir) => {
  const r = await comprobarYGuardar({ texto: "https://mi-openbot.up.railway.app", fetch: descriptor(), dir });
  assert.deepEqual(r, { ok: true, origin: "https://mi-openbot.up.railway.app", nombre: "OpenBot" });
  assert.deepEqual(JSON.parse(readFileSync(path.join(dir, ARCHIVO), "utf8")), { origin: "https://mi-openbot.up.railway.app" });
  assert.equal(statSync(path.join(dir, ARCHIVO)).mode & 0o777, 0o600, "solo la persona lo lee");
  assert.deepEqual(leerDireccion(dir), { origin: "https://mi-openbot.up.railway.app" });
}));

test("sin esquema, con espacios y barra final: guarda solo el origen https", () => conCarpeta(async (dir) => {
  const r = await comprobarYGuardar({ texto: "  mi-openbot.up.railway.app/  ", fetch: descriptor(), dir });
  assert.equal(r.ok, true);
  assert.equal(r.origin, "https://mi-openbot.up.railway.app");
}));

test("http:// público: se rechaza sin llamar a la red y sin guardar", () => conCarpeta(async (dir) => {
  const f = sinLlamadas();
  const r = await comprobarYGuardar({ texto: "http://mi-openbot.up.railway.app", fetch: f, dir });
  assert.equal(r.ok, false);
  assert.equal(r.mensaje, textoDeProblema("publicHttp"));
  assert.match(r.mensaje, /https/);
  assert.equal(f.llamadas, 0);
  assert.equal(existsSync(path.join(dir, ARCHIVO)), false);
}));

test("http:// en localhost (pruebas) y red privada sí se admite", () => conCarpeta(async (dir) => {
  const r = await comprobarYGuardar({ texto: "http://127.0.0.1:8080", fetch: descriptor(), dir });
  assert.equal(r.ok, true);
  assert.equal(r.origin, "http://127.0.0.1:8080");
}));

test("respuesta sin environmentId: «no es un OpenBot» y no se guarda", () => conCarpeta(async (dir) => {
  for (const cuerpo of [{}, { environmentId: "" }, { environmentId: 5 }, { otra: "cosa" }]) {
    const r = await comprobarYGuardar({ texto: "https://otro.example.com", fetch: descriptor(cuerpo), dir });
    assert.equal(r.ok, false);
    assert.equal(r.mensaje, textoDeProblema("notMausBot"));
    assert.match(r.mensaje, /no hay un OpenBot/i);
  }
  const r404 = await comprobarYGuardar({ texto: "https://otro.example.com", fetch: async () => new Response("no", { status: 404 }), dir });
  assert.equal(r404.mensaje, textoDeProblema("notMausBot"));
  assert.equal(existsSync(path.join(dir, ARCHIVO)), false);
}));

test("servidor caído: «no llega» y no se guarda", () => conCarpeta(async (dir) => {
  const caido = async () => { throw Object.assign(new TypeError("fetch failed"), { cause: Object.assign(new Error("connect ECONNREFUSED"), { code: "ECONNREFUSED" }) }); };
  const r = await comprobarYGuardar({ texto: "https://caido.example.com", fetch: caido, dir });
  assert.equal(r.ok, false);
  assert.equal(r.mensaje, textoDeProblema("unreachable"));
  assert.match(r.mensaje, /^No llega/);
  assert.equal(existsSync(path.join(dir, ARCHIVO)), false);
}));

test("texto vacío, código o basura: mensaje en español y nada guardado", () => conCarpeta(async (dir) => {
  const f = sinLlamadas();
  for (const texto of ["", "   ", "no es una dirección", "sk-1234567890abcdef1234567890abcdef"]) {
    const r = await comprobarYGuardar({ texto, fetch: f, dir });
    assert.equal(r.ok, false, texto);
    assert.match(r.mensaje, ESPANOL, texto);
  }
  assert.equal(existsSync(path.join(dir, ARCHIVO)), false);
}));

test("hay frase en español para cada problema que puede devolver la base, y ninguna en inglés", () => {
  for (const problema of Object.keys(CONNECT_PROBLEM_KEYS)) {
    const t = textoDeProblema(problema);
    assert.notEqual(t, TEXTO_GENERICO, `falta la frase de «${problema}»`);
    assert.match(t, ESPANOL, problema);
    assert.doesNotMatch(t, INGLES, `${problema}: ${t}`);
    assert.ok(t.length <= 140, `frase corta: ${problema}`);
  }
  assert.match(textoDeProblema("algo-nuevo"), ESPANOL);
  assert.equal(textoDeProblema("algo-nuevo"), TEXTO_GENERICO);
});

test("leerDireccion solo se fía de un origen http(s) bien formado", () => conCarpeta((dir) => {
  assert.equal(leerDireccion(dir), null, "sin archivo");
  for (const malo of ["no json", JSON.stringify({ origin: "javascript:alert(1)" }), JSON.stringify({ origin: "file:///etc/passwd" }), JSON.stringify({}), JSON.stringify({ origin: 5 })]) {
    writeFileSync(path.join(dir, ARCHIVO), malo);
    assert.equal(leerDireccion(dir), null, malo);
  }
  writeFileSync(path.join(dir, ARCHIVO), JSON.stringify({ origin: "https://a.example.com/ruta?x=1" }));
  assert.deepEqual(leerDireccion(dir), { origin: "https://a.example.com" });
}));

test("una dirección buena no pisa la anterior si la siguiente es mala", () => conCarpeta(async (dir) => {
  await comprobarYGuardar({ texto: "https://uno.example.com", fetch: descriptor(), dir });
  const r = await comprobarYGuardar({ texto: "http://dos.example.com", fetch: sinLlamadas(), dir });
  assert.equal(r.ok, false);
  assert.deepEqual(leerDireccion(dir), { origin: "https://uno.example.com" });
}));

test("el código de la base se reutiliza, no se copia: openbot-inicio importa server-probe", () => {
  const fuente = readFileSync(path.join(arbol, "electron", "openbot-inicio.mjs"), "utf8");
  assert.match(fuente, /from "\.\/server-probe\.mjs"/);
  assert.doesNotMatch(fuente, /function (probeServer|parseServerInput|describe)\b/);
});
