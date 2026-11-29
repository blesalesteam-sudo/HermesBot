// El README-MAC.md solo nombra comandos, workflow, tag y menús que existen de verdad.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { RAIZ_MAC, RAIZ_REPO, leerFijado } from "../scripts/lib.mjs";
import { leer } from "./ayuda.mjs";

const readme = leer(RAIZ_REPO, "README-MAC.md");
const paquete = JSON.parse(leer(RAIZ_MAC, "package.json"));
const yml = leer(RAIZ_REPO, ".github", "workflows", "release-mac.yml");

test("cada «npm run X» del README es un script de package.json", () => {
  const usados = [...readme.matchAll(/npm run (\S+)/g)].map((m) => m[1]);
  assert.ok(usados.length >= 3);
  for (const s of usados) assert.ok(paquete.scripts[s], `no existe el script ${s}`);
  assert.ok(paquete.scripts.test);
});

test("los scripts y opciones de construir que usa el README existen", () => {
  for (const f of ["descargar", "parchear", "construir"]) assert.ok(existsSync(path.join(RAIZ_MAC, "scripts", `${f}.mjs`)));
  const construir = leer(RAIZ_MAC, "scripts", "construir.mjs");
  for (const o of ["--version", "--solo-dir", "--arch"]) assert.ok(construir.includes(o) && readme.includes(o), o);
});

test("el nombre del workflow, el tag y el repositorio del README coinciden con el yml", () => {
  assert.match(yml, /^name: Release Mac$/m);
  assert.ok(readme.includes("**Release Mac**"));
  assert.match(yml, /TAG: openbot-mac-v\$\{\{ inputs\.version \}\}/);
  assert.ok(readme.includes("openbot-mac-v0.1.0"));
  assert.match(yml, /REPO_RELEASES: blesalesteam-sudo\/HermesBot/);
  assert.ok(readme.includes("https://github.com/blesalesteam-sudo/HermesBot.git"));
  assert.ok(readme.includes("OpenBot-0.1.0-universal.dmg"));
});

test("la rama y el menú del README existen", () => {
  assert.ok(readme.includes("git checkout openbot/fase1-mac"));
  assert.ok(leer(RAIZ_MAC, "patches", "03-abrir-openbot.patch").includes("Cambiar servidor"));
  assert.ok(readme.includes("OpenBot > Cambiar servidor…"));
  assert.ok(leerFijado().commit);
});
