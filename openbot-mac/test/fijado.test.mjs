// Lo mínimo para dejar la carpeta lista para el CI; la batería completa de pruebas es del paso D.
import assert from "node:assert/strict";
import { test } from "node:test";
import { leerFijado, leerOmbCommit } from "../scripts/lib.mjs";

test("el commit sale del Dockerfile del servidor, una sola fuente", () => {
  const { commit, repo } = leerFijado();
  assert.match(commit, /^[0-9a-f]{40}$/);
  assert.equal(repo, "https://github.com/milind-soni/OpenMausBot.git");
});

test("sin ARG OMB_COMMIT falla en vez de adivinar", () => {
  assert.throws(() => leerOmbCommit("FROM node:24\n"), /OMB_COMMIT/);
});
