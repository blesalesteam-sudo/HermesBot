// Alcance de la fase 1: la ventana muestra la web de OpenBot tal cual. Estas comprobaciones miran el parche 03
// (sin descargar nada) para que no vuelvan a colarse funciones que la web no tiene.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const parche = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "patches", "03-abrir-openbot.patch"), "utf8");
const añadidas = parche.split("\n").filter((l) => l.startsWith("+") && !l.startsWith("+++")).join("\n");

test("no sale la barra lateral de lugares (ni «Este Mac» ni otros servidores)", () => {
  assert.match(añadidas, /wanted: \(\) => false &&/);
});
test("no se registra el atajo global de dictado", () => {
  assert.match(añadidas, /talk\.start\(\{[^\n]*remote: \(\) => true,/);
});
test("el menú no ofrece abrir al iniciar sesión", () => {
  assert.match(añadidas, /openAtLogin: null,/);
});
test("el menú solo añade «Cambiar servidor…»", () => {
  assert.equal((añadidas.match(/label: "/g) ?? []).length, 1);
  assert.match(añadidas, /label: "Cambiar servidor…"/);
});
