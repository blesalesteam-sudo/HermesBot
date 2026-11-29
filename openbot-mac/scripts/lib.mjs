// Utilidades comunes de los scripts de la ventana del Mac. Sin dependencias.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const RAIZ_MAC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const RAIZ_REPO = path.resolve(RAIZ_MAC, "..");
export const DOCKERFILE = path.join(RAIZ_REPO, "hermesbot-next", "Dockerfile");
export const LOGO = path.join(RAIZ_REPO, "hermesbot-next", "overlay", "scripts", "logo", "gen-openbot-logo.mjs");
export const PARCHES = path.join(RAIZ_MAC, "patches");
export const OVERLAY = path.join(RAIZ_MAC, "overlay");
export const TRABAJO = path.join(RAIZ_MAC, ".trabajo");

/** El commit fijado de OpenMausBot: el mismo `ARG OMB_COMMIT` que usa el Dockerfile del servidor (una sola fuente). */
export function leerOmbCommit(dockerfile) {
  const commit = /^ARG OMB_COMMIT=([0-9a-f]{40})\s*$/m.exec(dockerfile)?.[1];
  if (!commit) throw new Error("No encuentro `ARG OMB_COMMIT=<40 hex>` en el Dockerfile.");
  return commit;
}

export function leerOmbRepo(dockerfile) {
  const repo = /^ARG OMB_REPO=(\S+)\s*$/m.exec(dockerfile)?.[1];
  if (!repo) throw new Error("No encuentro `ARG OMB_REPO=` en el Dockerfile.");
  return repo;
}

export const leerFijado = (dockerfile = DOCKERFILE) => {
  const texto = readFileSync(dockerfile, "utf8");
  return { commit: leerOmbCommit(texto), repo: leerOmbRepo(texto) };
};

/** Lee `--nombre valor` de los argumentos. */
export function opcion(argv, nombre, porDefecto = undefined) {
  const i = argv.indexOf(`--${nombre}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : porDefecto;
}

export const falla = (mensaje) => { console.error(`Error: ${mensaje}`); process.exit(1); };
