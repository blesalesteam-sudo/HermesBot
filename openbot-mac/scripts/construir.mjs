// Construye el .dmg con electron-builder a partir del árbol parcheado.
// Uso: node openbot-mac/scripts/construir.mjs --version X.Y.Z [--destino carpeta] [--arch universal|arm64|x64] [--solo-dir]
//   --solo-dir: deja la app sin empaquetar en .dmg (para pruebas; no hace falta un Mac para `--linux`).
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { RAIZ_MAC, TRABAJO, falla, opcion } from "./lib.mjs";

const version = opcion(process.argv, "version");
if (!/^\d+\.\d+\.\d+$/.test(version ?? "")) falla("hace falta --version con la forma X.Y.Z.");
const arbol = path.resolve(opcion(process.argv, "destino", path.join(TRABAJO, "omb")));
const arch = opcion(process.argv, "arch", "universal");
if (!["universal", "arm64", "x64"].includes(arch)) falla("--arch es universal, arm64 o x64.");
const electron = JSON.parse(readFileSync(path.join(RAIZ_MAC, "package.json"), "utf8")).devDependencies.electron;
const bin = path.join(RAIZ_MAC, "node_modules", ".bin", "electron-builder");

const args = [
  "--projectDir", arbol, "--config", path.join(arbol, "electron-builder.yml"), "--publish", "never", "-c.npmRebuild=false", "-c.nodeGypRebuild=false",
  ...(process.argv.includes("--solo-dir") ? [process.platform === "darwin" ? "--mac" : "--linux", "dir", `--${arch === "universal" ? "x64" : arch}`] : ["--mac", "dmg", `--${arch}`]),
  `-c.extraMetadata.version=${version}`, `-c.electronVersion=${electron}`,
];
const r = spawnSync(bin, args, { stdio: "inherit", env: { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: "false" } });
process.exit(r.status ?? 1);
