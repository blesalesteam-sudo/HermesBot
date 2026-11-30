// Criterio 31 (estático): reabrir desde el Dock / segunda instancia pasa por openBotInicio y no por la «casa» del servidor local.
// El humo con la app real (cerrar, activar, segunda instancia, Cmd+Q) está en smoke.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { arbolParcheado, leer } from "./ayuda.mjs";

const arbol = await arbolParcheado();
const main = leer(arbol, "electron", "main.mjs");
const inicio = leer(arbol, "electron", "openbot-inicio.mjs");
const trozo = (desde, hasta) => { const a = main.indexOf(desde); assert.ok(a >= 0, `no está: ${desde}`); const b = main.indexOf(hasta, a); assert.ok(b > a, `no está: ${hasta}`); return main.slice(a, b); };

test("openWindowForLink y el evento activate reabren con openBotInicio.reabrir(), sin showHome() ni contar ventanas ocultas", () => {
  const cuerpo = trozo("openWindowForLink = () =>", "}).finally(() => allWindowsClosedQuit.settleStartup())");
  assert.match(main, /openWindowForLink = \(\) => void openBotInicio\.reabrir\(\)/);
  assert.match(cuerpo, /app\.on\("activate", \(\) => \{ if \(!desktopTray\?\.show\(\)\) openWindowForLink\(\); \}\)/);
  assert.doesNotMatch(cuerpo, /showHome\(/, "activate no abre la casa del servidor local");
  assert.doesNotMatch(cuerpo, /appWindows\(\)/, "activate no cuenta ventanas (las ocultas auxiliares no deben impedir reabrir)");
  assert.doesNotMatch(cuerpo, /createWindow\(/, "la ventana la crea openBotInicio");
});

test("la segunda instancia y los enlaces (revealForLink) pasan por openWindowForLink, no por activateExistingWindow(appWindows())", () => {
  const f = trozo("function revealForLink() {", "\n}\n");
  assert.match(f, /openWindowForLink\?\.\(\)/);
  assert.doesNotMatch(f, /activateExistingWindow|appWindows/, "no se enseña por error una ventana auxiliar oculta");
  assert.match(trozo('app.on("second-instance"', "\n});"), /revealForLink\(\)/);
});

test("createOpenBotInicio recibe `crear` (la ventana principal sin navegar) y reabrir() muestra la viva o crea y navega", () => {
  assert.match(main, /createOpenBotInicio\(\{[^\n]*crear: \(\) => createWindow\(\{ deferNavigation: true \}\)/);
  const r = inicio.slice(inicio.indexOf("reabrir() {"), inicio.indexOf("change() {"));
  assert.match(r, /crear\(\)/);
  assert.match(r, /navegar\(this\.origen\(\)\)/, "abre la dirección guardada o la de por defecto, con la capa de carga");
  assert.match(r, /isMinimized\(\)\) win\.restore\(\)/);
  assert.match(r, /win\.show\(\); win\.focus\(\)/);
});
