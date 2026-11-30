// Pasan los tests de la propia base de lo que reutilizamos, sobre el árbol parcheado.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { arbolParcheado } from "./ayuda.mjs";

const arbol = await arbolParcheado();
// Sin NODE_TEST_CONTEXT, el `node --test` hijo imprime su informe en vez de mandarlo al ejecutor que lo lanza.
const { NODE_TEST_CONTEXT: _, ...entorno } = process.env;
const base = ["server-probe", "server-address", "saved-server", "desktop-notifications", "main-navigation"];

for (const nombre of base) {
  test(`${nombre}.node-test.mjs de la base pasa en el árbol parcheado`, () => {
    const archivo = `electron/${nombre}.node-test.mjs`;
    assert.ok(existsSync(path.join(arbol, archivo)), `la base ya no trae ${archivo}`);
    const r = spawnSync(process.execPath, ["--test", archivo], { cwd: arbol, encoding: "utf8", timeout: 120_000, env: entorno });
    assert.equal(r.status, 0, `${r.stdout.split("\n").filter((l) => /✖|fail|Error/.test(l)).join("\n")}\n${r.stderr}`);
    assert.match(r.stdout, /ℹ fail 0/);
    assert.doesNotMatch(r.stdout, /ℹ pass 0\b/);
  });
}
