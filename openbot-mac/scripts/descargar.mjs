// Descarga la carcasa de OpenMausBot en el commit fijado del Dockerfile y comprueba que el HEAD es ese commit.
// Uso: node openbot-mac/scripts/descargar.mjs [--destino carpeta-vacia]
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import path from "node:path";
import { TRABAJO, falla, leerFijado, opcion } from "./lib.mjs";

export function descargar({ destino, commit, repo }) {
  if (existsSync(destino) && readdirSync(destino).length > 0) throw new Error(`La carpeta ${destino} no está vacía.`);
  mkdirSync(destino, { recursive: true });
  const git = (...args) => execFileSync("git", args, { cwd: destino, stdio: ["ignore", "pipe", "inherit"] }).toString().trim();
  git("init", "-q", ".");
  git("remote", "add", "origin", repo);
  git("fetch", "-q", "--depth", "1", "origin", commit);
  git("checkout", "-q", "FETCH_HEAD");
  const cabeza = git("rev-parse", "HEAD");
  if (cabeza !== commit) throw new Error(`El HEAD descargado (${cabeza}) no es el OMB_COMMIT (${commit}).`);
  return cabeza;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const destino = path.resolve(opcion(process.argv, "destino", path.join(TRABAJO, "omb")));
  const { commit, repo } = leerFijado();
  try {
    console.log(`Descargando OpenMausBot ${commit.slice(0, 7)} en ${destino}`);
    console.log(`HEAD: ${descargar({ destino, commit, repo })}`);
  } catch (error) { falla(error.message); }
}
