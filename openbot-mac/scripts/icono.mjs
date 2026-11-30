// El icono de OpenBot, generado con el trazo de hermesbot-next/overlay/scripts/logo/gen-openbot-logo.mjs (variante `mac`).
// Uso: node openbot-mac/scripts/icono.mjs <carpeta-del-arbol-parcheado>
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { LOGO, falla } from "./lib.mjs";

/** Genera el SVG `mac` del logo y devuelve su texto. */
export function svgDelLogo() {
  const carpeta = mkdtempSync(path.join(tmpdir(), "openbot-logo-"));
  try {
    execFileSync(process.execPath, [LOGO, carpeta], { stdio: ["ignore", "ignore", "inherit"] });
    return readFileSync(path.join(carpeta, "logo5-mac.svg"), "utf8");
  } finally { rmSync(carpeta, { recursive: true, force: true }); }
}

/** PNG cuadrado del ancho dado a partir del SVG del logo. */
export async function pngDelLogo(ancho) {
  const { Resvg } = await import("@resvg/resvg-js");
  return new Resvg(svgDelLogo(), { fitTo: { mode: "width", value: ancho } }).render().asPng();
}

export async function escribirIconos(arbol) {
  mkdirSync(path.join(arbol, "build"), { recursive: true });
  writeFileSync(path.join(arbol, "build", "icon.png"), await pngDelLogo(1024));
  writeFileSync(path.join(arbol, "electron", "resources", "app-icon.png"), await pngDelLogo(512));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (!process.argv[2]) falla("uso: icono.mjs <carpeta-del-arbol>");
  await escribirIconos(path.resolve(process.argv[2]));
}
