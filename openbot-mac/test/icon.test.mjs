// El icono sale del trazo de gen-openbot-logo.mjs (variante mac), es PNG y no es el de la base.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { pngDelLogo, svgDelLogo } from "../scripts/icono.mjs";
import { arbolLimpio, arbolParcheado } from "./ayuda.mjs";

const FIRMA_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const dimensiones = (png) => ({ firma: png.subarray(0, 8), ancho: png.readUInt32BE(16), alto: png.readUInt32BE(20) });
const sha = (b) => createHash("sha256").update(b).digest("hex");
const limpio = await arbolLimpio(), parcheado = await arbolParcheado();

test("build/icon.png es un PNG de 1024×1024", () => {
  const d = dimensiones(readFileSync(path.join(parcheado, "build", "icon.png")));
  assert.ok(d.firma.equals(FIRMA_PNG));
  assert.equal(d.ancho, 1024);
  assert.equal(d.alto, 1024);
});

test("el icono de la ventana (app-icon.png) es un PNG de 512×512", () => {
  const d = dimensiones(readFileSync(path.join(parcheado, "electron", "resources", "app-icon.png")));
  assert.ok(d.firma.equals(FIRMA_PNG));
  assert.deepEqual([d.ancho, d.alto], [512, 512]);
});

test("es el logo de OpenBot generado ahora mismo, no un archivo copiado", async () => {
  assert.equal(sha(readFileSync(path.join(parcheado, "build", "icon.png"))), sha(await pngDelLogo(1024)));
  assert.match(svgDelLogo(), /^\s*<svg/);
});

test("no es el de la base: ni sus iconos están en el árbol ni los bytes coinciden", () => {
  for (const f of ["icon.icns", "icon.ico", "icon.svg", "icon-1024.png", "background.png", "background@2x.png"]) {
    assert.ok(existsSync(path.join(limpio, "build", f)), `la base tiene build/${f}`);
    assert.equal(existsSync(path.join(parcheado, "build", f)), false, `build/${f} sigue en el árbol parcheado`);
  }
  const suyo = sha(readFileSync(path.join(limpio, "build", "icon-1024.png")));
  assert.notEqual(sha(readFileSync(path.join(parcheado, "build", "icon.png"))), suyo);
  assert.notEqual(sha(readFileSync(path.join(parcheado, "electron", "resources", "app-icon.png"))), sha(readFileSync(path.join(limpio, "electron", "resources", "app-icon.png"))));
});
