// URL por defecto, la guardada manda, y la pantalla de carga y de error (sin Electron: el humo con xvfb está en smoke.test.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { RAIZ_MAC } from "../scripts/lib.mjs";
import { arbolParcheado, leer } from "./ayuda.mjs";

const arbol = await arbolParcheado();
const cargar = (f) => import(pathToFileURL(path.join(arbol, "electron", f)).href);
const { URL_POR_DEFECTO } = await cargar("openbot-config.mjs");
const { ARCHIVO, ESPERA_MS, direccionInicial, direccionPorDefecto } = await cargar("openbot-inicio.mjs");
const { windowBackground } = await cargar("window-chrome.mjs");
const carpeta = () => mkdtempSync(path.join(tmpdir(), "openbot-carga-"));
const conCarpeta = (fn) => { const d = carpeta(); try { return fn(d); } finally { rmSync(d, { recursive: true, force: true }); } };

test("la URL por defecto es el OpenBot de Railway, en una constante única y con su origen apuntado", () => {
  assert.equal(URL_POR_DEFECTO, "https://hermesbot-next-production.up.railway.app");
  const fuente = leer(RAIZ_MAC, "overlay", "electron", "openbot-config.mjs");
  assert.equal((fuente.match(/https:\/\//g) ?? []).length, 1, "la dirección solo aparece una vez");
  assert.match(fuente, /hermesbot-next/);
  assert.match(fuente, /0\.1\.181/);
  for (const f of ["openbot-inicio.mjs", "openbot-cargando.html", "openbot-inicio.html"]) {
    assert.doesNotMatch(leer(RAIZ_MAC, "overlay", "electron", f), /hermesbot-next-production/, `${f} no repite la dirección`);
  }
});

test("sin dirección guardada se abre la de por defecto, sin preguntar", () => conCarpeta((dir) => {
  assert.equal(direccionInicial(dir, {}), URL_POR_DEFECTO);
  assert.equal(direccionPorDefecto({}), URL_POR_DEFECTO);
}));

test("con dirección guardada manda la guardada", () => conCarpeta((dir) => {
  writeFileSync(path.join(dir, ARCHIVO), JSON.stringify({ origin: "https://otro.example.com" }));
  assert.equal(direccionInicial(dir, {}), "https://otro.example.com");
  assert.equal(direccionInicial(dir, { OPENBOT_URL_POR_DEFECTO: "http://127.0.0.1:1" }), "https://otro.example.com", "ni siquiera la de pruebas la pisa");
}));

test("una dirección guardada rota se ignora y se abre la de por defecto", () => conCarpeta((dir) => {
  writeFileSync(path.join(dir, ARCHIVO), JSON.stringify({ origin: "javascript:alert(1)" }));
  assert.equal(direccionInicial(dir, {}), URL_POR_DEFECTO);
}));

test("OPENBOT_URL_POR_DEFECTO (solo para pruebas) cambia la de por defecto", () => {
  assert.equal(direccionPorDefecto({ OPENBOT_URL_POR_DEFECTO: "http://127.0.0.1:9" }), "http://127.0.0.1:9");
});

test("la pantalla de carga existe y tiene logo, nombre e indicador, en español", () => {
  const html = leer(RAIZ_MAC, "overlay", "electron", "openbot-cargando.html");
  assert.match(html, /<html lang="es"/);
  assert.match(html, /<title>OpenBot<\/title>/);
  assert.match(html, /<img src="resources\/app-icon\.png"/, "el logo es el icono ya generado");
  assert.ok(existsSync(path.join(arbol, "electron", "resources", "app-icon.png")), "el icono está en el árbol parcheado");
  assert.match(html, /<h1 id="nombre">OpenBot<\/h1>/);
  assert.match(html, /class="indicador"/);
  assert.match(html, /@keyframes gira/);
  assert.match(html, /Cargando OpenBot…/);
  assert.doesNotMatch(html, /https?:\/\//, "no pide nada a internet");
});

test("la pantalla de carga usa el mismo fondo que la ventana de la web (sin flash blanco)", () => {
  const html = leer(RAIZ_MAC, "overlay", "electron", "openbot-cargando.html");
  assert.ok(html.includes(`--fondo: ${windowBackground(false)}`), "fondo claro");
  assert.ok(html.includes(`--fondo: ${windowBackground(true)}`), "fondo oscuro");
  assert.match(html, /prefers-color-scheme: dark/);
});

test("el error dice «No se puede conectar con OpenBot» y ofrece Reintentar y Cambiar servidor…", () => {
  const html = leer(RAIZ_MAC, "overlay", "electron", "openbot-cargando.html");
  assert.match(html, /No se puede conectar con OpenBot/);
  assert.match(html, /<button id="reintentar">Reintentar<\/button>/);
  assert.match(html, /<button id="cambiar"[^>]*>Cambiar servidor…<\/button>/);
  assert.match(html, /openbot-accion:\/\/reintentar/);
  assert.match(html, /openbot-accion:\/\/cambiar/);
  const inicio = leer(arbol, "electron", "openbot-inicio.mjs");
  assert.match(inicio, /ACCION = "openbot-accion:\/\/"/);
  assert.match(inicio, /accion === "reintentar"/);
  assert.match(inicio, /accion === "cambiar"/);
});

test("hay un tiempo de espera razonable antes del aviso (entre 10 y 60 s)", () => {
  assert.ok(ESPERA_MS >= 10_000 && ESPERA_MS <= 60_000, String(ESPERA_MS));
});

test("la pantalla de dirección solo sale con «Cambiar servidor…»: el arranque no la abre", () => {
  const inicio = leer(arbol, "electron", "openbot-inicio.mjs");
  assert.match(inicio, /start\(\) \{ entrar\(direccionInicial\(dir\(\)\), "OpenBot"\); \}/);
  assert.match(inicio, /change\(\) \{ mostrar\(\); \}/);
  const main = leer(arbol, "electron", "main.mjs");
  assert.match(main, /openBotInicio\.start\(\);/);
  assert.match(main, /onChangeServer: \(\) => openBotInicio\.change\(\)/);
  assert.match(main, /if \(openBotInicio\.fallo\(validatedURL, errorCode, errorDescription\)\) return;/, "el fallo de carga lo atiende el aviso, no la ventana de la base");
  assert.match(leer(arbol, "electron", "menu.mjs"), /label: "Cambiar servidor…"/);
});
