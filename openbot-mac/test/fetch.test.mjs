// Criterio 1: el HEAD descargado es el OMB_COMMIT de hermesbot-next/Dockerfile. Necesita red (GitHub), igual que el CI.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DOCKERFILE, leerFijado, leerOmbCommit, leerOmbRepo } from "../scripts/lib.mjs";
import { descargar } from "../scripts/descargar.mjs";
import { arbolLimpio, leer } from "./ayuda.mjs";

const git = (cwd, ...a) => execFileSync("git", a, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const temporal = () => mkdtempSync(path.join(tmpdir(), "openbot-fetch-"));

test("el script lee el commit del Dockerfile del servidor (una sola fuente)", () => {
  const dockerfile = leer(DOCKERFILE);
  assert.equal(leerFijado().commit, leerOmbCommit(dockerfile));
  assert.equal(leerFijado().repo, leerOmbRepo(dockerfile));
  assert.match(leerFijado().commit, /^[0-9a-f]{40}$/);
});

test("el script no repite el commit: no hay 40 hex escritos en scripts ni en el workflow", () => {
  const raiz = path.resolve(import.meta.dirname, "..");
  for (const f of ["scripts/lib.mjs", "scripts/descargar.mjs", "scripts/parchear.mjs", "scripts/construir.mjs", "../.github/workflows/release-mac.yml"]) {
    assert.doesNotMatch(leer(raiz, f), /\b[0-9a-f]{40}\b/, f);
  }
});

test("descargar un commit de un repositorio local deja el HEAD en ese commit", () => {
  const origen = temporal(), destino = path.join(temporal(), "d");
  try {
    git(origen, "init", "-q", ".");
    git(origen, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "uno");
    const commit = git(origen, "rev-parse", "HEAD");
    git(origen, "config", "uploadpack.allowAnySHA1InWant", "true");
    assert.equal(descargar({ destino, commit, repo: origen }), commit);
    assert.equal(git(destino, "rev-parse", "HEAD"), commit);
  } finally { rmSync(origen, { recursive: true, force: true }); rmSync(path.dirname(destino), { recursive: true, force: true }); }
});

test("un commit que no existe en el repositorio hace fallar la descarga", () => {
  const origen = temporal(), destino = path.join(temporal(), "d");
  try {
    git(origen, "init", "-q", ".");
    git(origen, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "uno");
    git(origen, "config", "uploadpack.allowAnySHA1InWant", "true");
    assert.throws(() => descargar({ destino, commit: "0".repeat(40), repo: origen }));
  } finally { rmSync(origen, { recursive: true, force: true }); rmSync(path.dirname(destino), { recursive: true, force: true }); }
});

test("no descarga encima de una carpeta con cosas", () => {
  const d = temporal();
  try {
    mkdirSync(path.join(d, "x"));
    writeFileSync(path.join(d, "x", "a"), "a");
    assert.throws(() => descargar({ destino: path.join(d, "x"), ...leerFijado() }), /no está vacía/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test("la descarga real de OpenMausBot queda en el OMB_COMMIT del Dockerfile", async () => {
  const arbol = await arbolLimpio();
  assert.equal(git(arbol, "rev-parse", "HEAD"), leerFijado().commit);
  assert.equal(git(arbol, "status", "--porcelain"), "", "la copia limpia no debe tener cambios");
});
