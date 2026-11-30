// Criterio 2: los siete parches aplican limpios (--fuzz=0, sin .rej ni .orig, sin desfase) sobre el commit fijado.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PARCHES } from "../scripts/lib.mjs";
import { aplicarParches } from "../scripts/parchear.mjs";
import { copiaDelLimpio, leer } from "./ayuda.mjs";

const esperados = ["01-identidad.patch", "02-sin-actualizador.patch", "03-abrir-openbot.patch", "04-mac-dmg.patch", "05-arranque-rapido.patch", "06-pantalla-de-carga-hasta-pintar.patch", "07-reabrir-desde-el-dock.patch"];
const copia = async () => {
  const base = mkdtempSync(path.join(tmpdir(), "openbot-patches-"));
  return { base, arbol: await copiaDelLimpio(path.join(base, "omb")) };
};

test("hay exactamente los siete parches de la spec, en orden", () => {
  assert.deepEqual(readdirSync(PARCHES).filter((n) => n.endsWith(".patch")).sort(), esperados);
});

test("`patch` está instalado", () => {
  assert.equal(spawnSync("patch", ["--version"]).status, 0);
});

test("los siete aplican en orden, con código 0, sin .rej ni .orig", async () => {
  const { base, arbol } = await copia();
  try {
    assert.deepEqual(aplicarParches(arbol), esperados);
    const sobras = spawnSync("find", [arbol, "(", "-name", "*.rej", "-o", "-name", "*.orig", ")", "-not", "-path", "*/.git/*"], { encoding: "utf8" }).stdout.trim();
    assert.equal(sobras, "");
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test("cada parche aplica solo con --fuzz=0 y sin desfase («offset»)", async () => {
  const { base, arbol } = await copia();
  try {
    for (const nombre of esperados) {
      const r = spawnSync("patch", ["-p1", "--batch", "--fuzz=0", "-i", path.join(PARCHES, nombre)], { cwd: arbol, encoding: "utf8" });
      assert.equal(r.status, 0, `${nombre}: ${r.stdout}${r.stderr}`);
      assert.doesNotMatch(r.stdout, /offset|fuzz/i, `${nombre} aplica con desfase`);
    }
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test("aplicarlos dos veces falla (no son idempotentes a propósito)", async () => {
  const { base, arbol } = await copia();
  try {
    aplicarParches(arbol);
    assert.throws(() => aplicarParches(arbol), /no aplica limpio|desfase/);
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test("un parche con contexto cambiado se rechaza (el commit fijado manda)", async () => {
  const { base, arbol } = await copia();
  try {
    const mal = path.join(base, "parches");
    cpSync(PARCHES, mal, { recursive: true });
    // Se cambia una línea eliminada del parche: ya no coincide con la base.
    writeFileSync(path.join(mal, "01-identidad.patch"), leer(PARCHES, "01-identidad.patch").replace(/^-productName: .*$/m, "-productName: NoEsLaBase"));
    assert.throws(() => aplicarParches(arbol, mal), /no aplica limpio/);
    assert.ok(existsSync(arbol));
  } finally { rmSync(base, { recursive: true, force: true }); }
});
