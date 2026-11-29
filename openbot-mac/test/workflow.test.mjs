// Criterio 14 y forma del workflow (D5): se lanza con un tag openbot-mac-v* o a mano, versión X.Y.Z (del tag o de la entrada),
// permisos mínimos, release más artifact, firma comentada.
// Solo se prueba su forma, no su ejecución en GitHub. Sin dependencias de YAML: se leen las líneas.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { RAIZ_REPO } from "../scripts/lib.mjs";
import { leer } from "./ayuda.mjs";

const ruta = path.join(RAIZ_REPO, ".github", "workflows", "release-mac.yml");
const texto = leer(ruta);
const lineas = texto.split("\n");
const activas = lineas.filter((l) => !/^\s*#/.test(l));
const activo = activas.join("\n");
const comentadas = lineas.filter((l) => /^\s*#/.test(l)).join("\n");
const bloque = (nombre) => new RegExp(`^${nombre}:\\n((?:[ \\t].*\\n|\\n)*)`, "m").exec(activo + "\n")?.[1] ?? "";
const trabajo = (nombre) => new RegExp(`^  ${nombre}:\\n((?:    .*\\n|\\n)*)`, "m").exec(bloque("jobs") + "\n")?.[1] ?? "";

test("se dispara con push de tags openbot-mac-v* y con workflow_dispatch; nada más", () => {
  const on = bloque("on");
  assert.match(on, /^  workflow_dispatch:/m);
  assert.match(on, /^  push:\n    tags:\n      - "openbot-mac-v\*"\s*$/m);
  assert.deepEqual([...on.matchAll(/^  (\w+):/gm)].map((m) => m[1]).sort(), ["push", "workflow_dispatch"]);
  assert.doesNotMatch(on, /branches:/, "el push solo es de tags, no de ramas");
  for (const prohibido of ["pull_request", "pull_request_target", "schedule", "workflow_call", "workflow_run", "release", "create"]) {
    assert.doesNotMatch(activo, new RegExp(`^\\s{0,4}${prohibido}:`, "m"), prohibido);
  }
});

test("la entrada `version` es obligatoria", () => {
  const entradas = bloque("on");
  assert.match(entradas, /^      version:\n(?:\s+.*\n)*?\s+required: true/m);
  assert.deepEqual([...entradas.matchAll(/^      (\w+):\n/gm)].map((m) => m[1]), ["version"], "ninguna otra entrada");
});

test("con tag, la versión sale del nombre del tag (openbot-mac-vX.Y.Z → X.Y.Z); a mano, de la entrada; las dos se validan", () => {
  const paso = /- name: Sacar y comprobar la versión[\s\S]*?(?=\n  construir:|\n      - uses)/.exec(activo)?.[0] ?? "";
  assert.match(paso, /EVENTO: \$\{\{ github\.event_name \}\}/);
  assert.match(paso, /NOMBRE_TAG: \$\{\{ github\.ref_name \}\}/);
  assert.match(paso, /VERSION="\$\{NOMBRE_TAG#openbot-mac-v\}"/);
  assert.match(paso, /VERSION="\$VERSION_ENTRADA"/);
  assert.match(paso, /echo "version=\$VERSION" >> "\$GITHUB_OUTPUT"/);
  assert.match(activo, /version: \$\{\{ steps\.version\.outputs\.version \}\}/);
  // Se ejecuta el trozo de shell de verdad con un tag y con una entrada.
  const script = /run: \|\n((?:\s{10,}.*\n)+)/.exec(paso + "\n")?.[1].replace(/^ {10}/gm, "") ?? "";
  const carpeta = mkdtempSync(path.join(tmpdir(), "openbot-wf-"));
  const salida = (env) => {
    const archivo = path.join(carpeta, "salida"); writeFileSync(archivo, "");
    const r = spawnSync("bash", ["-c", script], { env: { PATH: process.env.PATH, GITHUB_OUTPUT: archivo, ...env }, encoding: "utf8" });
    return { ...r, stdout: readFileSync(archivo, "utf8") };
  };
  assert.equal(salida({ EVENTO: "push", NOMBRE_TAG: "openbot-mac-v1.2.3", VERSION_ENTRADA: "" }).stdout.trim(), "version=1.2.3");
  assert.equal(salida({ EVENTO: "workflow_dispatch", NOMBRE_TAG: "rama", VERSION_ENTRADA: "0.4.5" }).stdout.trim(), "version=0.4.5");
  for (const malo of ["openbot-mac-v1.2", "openbot-mac-v1.2.3-rc1", "openbot-mac-vx.y.z", "openbot-mac-v", "otro-v1.2.3"]) {
    const r = salida({ EVENTO: "push", NOMBRE_TAG: malo, VERSION_ENTRADA: "" });
    assert.notEqual(r.status, 0, malo);
    assert.equal(r.stdout, "", malo);
    assert.match(r.stderr, /X\.Y\.Z/);
  }
});

test("la versión solo acepta X.Y.Z (se ejecuta la misma expresión del workflow)", () => {
  const er = /grep -Eq '(\^\[0-9\]\+[^']+\$)'/.exec(activo)?.[1];
  assert.ok(er, "el workflow comprueba la versión con grep -E");
  const re = new RegExp(er);
  for (const bien of ["0.1.0", "1.2.3", "10.20.30", "0.0.0"]) assert.ok(re.test(bien), bien);
  for (const mal of ["", "1", "1.0", "v1.0.0", "1.0.0-rc1", "1.0.0.0", " 1.0.0", "1.0.0 ", "1.0.x", "a.b.c", "1.0.0; rm -rf /", "$(id)"]) assert.equal(re.test(mal), false, JSON.stringify(mal));
  assert.ok(/^pruebas|^  pruebas:/m.test(activo));
  // La entrada va por variable de entorno, no pegada en el script (evita inyección).
  assert.doesNotMatch(activo, /run:[^\n]*\$\{\{\s*(inputs|github\.event\.inputs)\./);
  // Ni la entrada ni el nombre del tag van pegados en un script: solo por variable de entorno.
  assert.doesNotMatch(activo, /run:[^\n]*\$\{\{\s*(github\.ref_name|needs\.)/);
});

test("permisos: contents: read por defecto y contents: write solo en el trabajo que publica; nada más", () => {
  const permisos = [...activo.matchAll(/^\s*(\w[\w-]*):\s*(read|write|none)\s*$/gm)].map((m) => [m[1], m[2]]);
  assert.deepEqual(permisos.map(([k]) => k), ["contents", "contents"]);
  assert.deepEqual(permisos.map(([, v]) => v).sort(), ["read", "write"]);
  assert.match(bloque("permissions"), /contents: read/);
  assert.match(trabajo("construir"), /permissions:\n\s+contents: write/);
  assert.doesNotMatch(trabajo("pruebas"), /permissions:/);
  assert.doesNotMatch(activo, /write-all|read-all|id-token|packages:|actions:|pull-requests:/);
});

test("runners: pruebas en ubuntu-24.04, construcción en macos-15 y después de las pruebas", () => {
  assert.match(trabajo("pruebas"), /runs-on: ubuntu-24\.04/);
  assert.match(trabajo("construir"), /runs-on: macos-15/);
  assert.match(trabajo("construir"), /needs: pruebas/);
  assert.match(trabajo("pruebas"), /node --test "openbot-mac\/test\/\*\.test\.mjs"/, "el patrón de archivos, no la carpeta");
  assert.match(activo, /node-version: 24/);
});

test("publica en GitHub Releases de blesalesteam-sudo/HermesBot con el tag openbot-mac-v<versión>, y falla si ya existe el release", () => {
  assert.match(activo, /^\s+REPO_RELEASES: blesalesteam-sudo\/HermesBot$/m);
  assert.match(activo, /TAG: openbot-mac-v\$\{\{ needs\.pruebas\.outputs\.version \}\}/);
  assert.match(activo, /VERSION: \$\{\{ needs\.pruebas\.outputs\.version \}\}/);
  assert.match(activo, /gh release create "\$TAG"[\s\S]*--repo "\$REPO_RELEASES"/);
  assert.match(activo, /gh release view "\$TAG" --repo "\$REPO_RELEASES"[\s\S]*exit 1/);
  assert.match(activo, /OpenBot-\*\.dmg\.sha256/);
});

test("con tag empujado no falla porque el tag ya exista; a mano sí falla si existe el tag", () => {
  const paso = /- name: Comprobar que la versión no existe ya[\s\S]*?(?=\n      - name: Instalar)/.exec(activo)?.[0] ?? "";
  const iPush = paso.indexOf('"$EVENTO" = "push"'), iTag = paso.indexOf("git ls-remote");
  assert.ok(iPush > 0 && iTag > iPush, "el atajo del tag va antes de comprobar el tag");
  assert.match(paso.slice(iPush, iTag), /exit 0/);
  assert.ok(paso.indexOf("gh release view") < iPush, "el release se comprueba siempre");
  assert.match(activo, /--target "\$GITHUB_SHA"/, "a mano, el release se crea sobre este commit");
  assert.match(activo, /if \[ "\$EVENTO" = "push" \]; then DESTINO=\(\); fi/, "con tag, el release usa el tag ya existente");
});

test("sube el .dmg como artifact del run (actions/upload-artifact) y además lo adjunta al release", () => {
  const paso = /- name: Subir el \.dmg como artifact[\s\S]*?(?=\n      #|\n      - name: Publicar)/.exec(activo)?.[0] ?? "";
  assert.match(paso, /uses: actions\/upload-artifact@v4/);
  assert.match(paso, /OpenBot-\*\.dmg\n/);
  assert.match(paso, /OpenBot-\*\.dmg\.sha256/);
  assert.match(paso, /if-no-files-found: error/);
  assert.ok(activo.indexOf("upload-artifact") < activo.indexOf("gh release create"), "el artifact queda subido aunque el release falle");
  assert.match(activo, /gh release create[\s\S]*OpenBot-\*\.dmg \\\n[\s\S]*OpenBot-\*\.dmg\.sha256/);
});

test("no hay tags ni pushes desde el workflow, ni acciones de terceros fuera de actions/*", () => {
  assert.doesNotMatch(activo, /git (push|tag)\b/);
  for (const uso of activo.matchAll(/uses:\s*(\S+)/g)) assert.match(uso[1], /^actions\/(checkout|setup-node|upload-artifact)@v\d+$/, uso[1]);
});

test("el bloque de firma y notarización está comentado, completo y sin valores", () => {
  for (const nombre of ["CSC_LINK", "CSC_KEY_PASSWORD", "APPLE_ID", "APPLE_APP_SPECIFIC_PASSWORD", "APPLE_TEAM_ID"]) {
    assert.match(comentadas, new RegExp(`${nombre}: \\$\\{\\{ secrets\\.${nombre} \\}\\}`), `${nombre} comentado como secreto`);
    assert.doesNotMatch(activo, new RegExp(nombre), `${nombre} no puede estar activo`);
  }
  assert.match(comentadas, /notarize: true/);
  assert.doesNotMatch(activo, /secrets\./, "ningún secreto activo");
  assert.doesNotMatch(activo, /notarize|CSC_|APPLE_/);
  // Sin valores: nada que parezca una clave, un correo o un ID de equipo escrito.
  assert.doesNotMatch(texto, /-----BEGIN|[A-Za-z0-9+/]{60,}={0,2}|[\w.+-]+@[\w-]+\.\w+/);
  assert.doesNotMatch(comentadas, /(APPLE_TEAM_ID|APPLE_ID|CSC_KEY_PASSWORD|CSC_LINK):\s*(?!\$\{\{ secrets\.)\S/);
});

test("la ficha del release dice en español cómo abrir una app sin firma en macOS", () => {
  for (const frase of ["Clic derecho", "Ajustes del Sistema > Privacidad y seguridad", "Abrir igualmente", "Entra directo", "desarrollador no identificado", "xattr -dr com.apple.quarantine /Applications/OpenBot.app", "macOS 15", "arrastra **OpenBot** a **Aplicaciones**", "no se actualiza sola", "Apache-2.0"]) {
    assert.ok(texto.includes(frase), `falta: ${frase}`);
  }
  assert.match(texto, /OpenBot-\$\{VERSION\}-universal\.dmg/);
  assert.match(texto, /No se pudo construir el \.dmg universal[\s\S]*-arm64[\s\S]*-x64/, "el plan B se explica en la ficha");
});

test("construye con la versión de la entrada y firma ad hoc, universal primero y plan B por arquitectura", () => {
  assert.match(activo, /construir\.mjs --version "\$VERSION"[^\n]*--arch universal/);
  assert.match(activo, /if: steps\.universal\.outcome == 'failure'/);
  assert.match(activo, /--arch arm64[\s\S]*--arch x64/);
});

test("pasa actionlint si está instalado (en la máquina o en el CI)", (t) => {
  const r = spawnSync("actionlint", [ruta], { encoding: "utf8" });
  if (r.error) return t.skip("actionlint no está instalado");
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("la spec no manda ejecutar `node --test openbot-mac/test/` (en Node 24 hay que usar el patrón de archivos)", () => {
  const spec = leer(RAIZ_REPO, "02-DOCS", "wiki", "sdd", "specs", "openbot-escritorio-mac.md");
  assert.ok(!/node --test openbot-mac\/test\/`/.test(spec), "la spec aún manda `node --test openbot-mac/test/`");
  assert.ok(spec.includes(`node --test "openbot-mac/test/*.test.mjs"`), "la spec debe dar el patrón de archivos");
});
