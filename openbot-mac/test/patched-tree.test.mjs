// Criterios 3 y 4 y el límite de tamaño de la spec (D2), sobre el árbol parcheado.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { arbolParcheado, claveYaml, leer } from "./ayuda.mjs";

const arbol = await arbolParcheado();
const yml = leer(arbol, "electron-builder.yml");
const ymlSinComentarios = yml.split("\n").filter((l) => !/^\s*#/.test(l)).join("\n");
const paquete = JSON.parse(leer(arbol, "package.json"));
const main = leer(arbol, "electron", "main.mjs");
const seccion = (texto, nombre) => new RegExp(`^${nombre}:\\n((?:[ \\t].*\\n|\\n)*)`, "m").exec(texto)?.[1] ?? "";

test("identidad: appId com.openbot.mac y productName OpenBot", () => {
  assert.equal(claveYaml(yml, "appId"), "com.openbot.mac");
  assert.equal(claveYaml(yml, "productName"), "OpenBot");
  assert.equal(paquete.productName, "OpenBot");
  assert.equal(paquete.name, "openbot");
  assert.equal(claveYaml(yml, "artifactName"), "OpenBot-${version}-${arch}.${ext}");
});

test("sin publish ni protocols: ni autoactualizador ni esquema openmausbot://", () => {
  assert.ok(["null", "~", undefined].includes(claveYaml(ymlSinComentarios, "publish")), `publish debe estar vacío, es: ${claveYaml(ymlSinComentarios, "publish")}`);
  assert.doesNotMatch(ymlSinComentarios, /^\s*(provider|owner|repo):/m, "ningún destino de publicación");
  assert.equal(claveYaml(ymlSinComentarios, "protocols"), undefined);
  assert.doesNotMatch(ymlSinComentarios, /^\s*protocols:/m);
  assert.doesNotMatch(ymlSinComentarios, /afterPack/);
  assert.equal(paquete.build, undefined);
});

test("no aparece milind-soni ni openmausbot:// en electron-builder.yml ni en package.json", () => {
  for (const [nombre, texto] of [["electron-builder.yml", ymlSinComentarios], ["package.json", leer(arbol, "package.json")]]) {
    assert.doesNotMatch(texto, /milind-soni/i, nombre);
    assert.doesNotMatch(texto, /openmausbot:\/\//i, nombre);
  }
});

test("la marca de la base no es la de este producto (nombre, descripción, desktopName)", () => {
  for (const campo of ["name", "productName", "description", "desktopName", "author"]) assert.doesNotMatch(String(paquete[campo]), /maus/i, campo);
  assert.doesNotMatch(claveYaml(yml, "productName") + claveYaml(yml, "appId"), /maus/i);
});

test("mac.target es solo dmg universal, sin firma de pago ni notarización", () => {
  const mac = seccion(ymlSinComentarios, "mac");
  assert.equal((mac.match(/^\s+- target:/gm) ?? []).length, 1, "un solo objetivo");
  assert.match(mac, /^\s+- target: dmg\s*\n\s+arch: universal\s*$/m);
  assert.doesNotMatch(mac, /\b(zip|pkg|mas)\b/);
  assert.match(mac, /^\s+identity: "-"/m, "firma ad hoc");
  assert.match(mac, /^\s+notarize: false/m);
  assert.match(mac, /^\s+hardenedRuntime: false/m);
});

test("no hay extraResources de control del ordenador, navegador, DuckDB, cloudflared ni dictado", () => {
  const recursos = seccion(ymlSinComentarios, "extraResources") + seccion(ymlSinComentarios, "mac");
  assert.match(recursos, /licenses\//);
  for (const prohibido of [/cua-driver|cua-sdk/, /browser-engine|dist-native\/browser/, /duckdb/i, /cloudflared/i, /Speech\.app/, /android-platform-tools/, /dist-companion|dist-server|\bto: server\b/]) {
    assert.doesNotMatch(recursos, prohibido, String(prohibido));
  }
  // Lo único que viaja como recurso son las licencias (Apache-2.0 de la base).
  const destinos = [...ymlSinComentarios.matchAll(/^\s+to: (\S+)/gm)].map((m) => m[1]);
  assert.ok(destinos.length > 0 && destinos.every((d) => d.startsWith("licenses/")), `solo licencias: ${destinos}`);
  assert.ok(destinos.includes("licenses/OpenMausBot-LICENSE.txt") && destinos.includes("licenses/OpenMausBot-NOTICE.txt"));
});

test("el micrófono es el único permiso declarado, en español", () => {
  const info = seccion(ymlSinComentarios, "mac").match(/extendInfo:\n((?:\s{4,}.*\n?)*)/)?.[1] ?? "";
  const claves = [...info.matchAll(/^\s+(\w+):/gm)].map((m) => m[1]);
  assert.deepEqual(claves, ["NSMicrophoneUsageDescription"]);
  assert.match(info, /OpenBot usa el micrófono/);
});

test("startUpdater no se ejecuta y no se registra su IPC", () => {
  const llamadas = (nombre) => [...main.matchAll(new RegExp(`(?<![\\w.])${nombre}\\(`, "g"))].length;
  assert.equal(llamadas("startUpdater"), 0);
  assert.equal(llamadas("registerUpdaterIpc"), 0);
});

test("sin analítica: launchAnalyticsAllowed es siempre falso", async () => {
  const { launchAnalyticsAllowed } = await import(pathToFileURL(path.join(arbol, "electron", "launch-analytics.mjs")).href);
  for (const choice of [true, null, false]) {
    for (const firstLaunch of [true, false]) {
      assert.equal(launchAnalyticsAllowed({ choice, firstLaunch, lastVersion: "0.0.1", packaged: true, env: {} }), false, `choice=${choice} firstLaunch=${firstLaunch}`);
    }
  }
});

test("sin autoactualizador: no hay app-update.yml en el árbol ni opciones que lo generen", () => {
  assert.equal(existsSync(path.join(arbol, "app-update.yml")), false);
  assert.doesNotMatch(ymlSinComentarios, /app-update|generateUpdatesFilesForAllChannels|latest-mac/);
});

test("los parches 03 y 05 cambian como mucho 150 líneas de electron/main.mjs (los cinco juntos)", () => {
  const stat = execFileSync("git", ["diff", "--numstat", "--", "electron/main.mjs"], { cwd: arbol, encoding: "utf8" }).trim().split("\t");
  const cambiadas = Number(stat[0]) + Number(stat[1]);
  assert.ok(cambiadas > 0, "main.mjs debería estar modificado");
  assert.ok(cambiadas <= 150, `main.mjs cambia ${cambiadas} líneas (máximo 150)`);
});

test("la carcasa conserva LICENSE y NOTICE de la base (Apache-2.0)", () => {
  assert.ok(existsSync(path.join(arbol, "LICENSE")) && existsSync(path.join(arbol, "NOTICE")));
});

test("el overlay llega al árbol: pantalla de inicio, preload e icono", () => {
  for (const f of ["electron/openbot-inicio.mjs", "electron/openbot-inicio-preload.cjs", "electron/openbot-inicio.html", "build/icon.png", "electron/resources/app-icon.png"]) {
    assert.ok(existsSync(path.join(arbol, f)), f);
  }
});

test("el arranque empaquetado usa el menú «Cambiar servidor…» y no arranca el servidor local", () => {
  assert.match(main, /openBotInicio\.start\(\)/);
  assert.match(main, /else if \(false\) \{\s*\n\s*const booted = await startServerPackaged\(\)/);
  assert.doesNotMatch(main, /setAsDefaultProtocolClient\("openmausbot"\)/);
  assert.match(leer(arbol, "electron", "menu.mjs"), /label: "Cambiar servidor…"/);
});
