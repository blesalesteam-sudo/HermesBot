// Aplica los parches de openbot-mac/patches en orden, copia el overlay y pone el icono de OpenBot.
// Uso: node openbot-mac/scripts/parchear.mjs [--destino carpeta-descargada]
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { OVERLAY, PARCHES, TRABAJO, falla, opcion } from "./lib.mjs";
import { escribirIconos } from "./icono.mjs";

const hallados = (carpeta, patron, acc = []) => {
  for (const nombre of readdirSync(carpeta)) {
    const ruta = path.join(carpeta, nombre);
    if (nombre === ".git" || nombre === "node_modules") continue;
    if (statSync(ruta).isDirectory()) hallados(ruta, patron, acc); else if (patron.test(nombre)) acc.push(ruta);
  }
  return acc;
};

/** Aplica cada parche con `patch -p1 --batch --fuzz=0`; falla ante cualquier problema, desfase, `.rej` o `.orig`. */
export function aplicarParches(arbol, carpeta = PARCHES) {
  const parches = readdirSync(carpeta).filter((n) => n.endsWith(".patch")).sort();
  if (parches.length === 0) throw new Error(`No hay parches en ${carpeta}.`);
  for (const nombre of parches) {
    const r = spawnSync("patch", ["-p1", "--batch", "--fuzz=0", "-i", path.join(carpeta, nombre)], { cwd: arbol, encoding: "utf8" });
    if (r.status !== 0) throw new Error(`El parche ${nombre} no aplica limpio:\n${r.stdout}${r.stderr}`);
    if (/offset|fuzz/i.test(r.stdout)) throw new Error(`El parche ${nombre} aplica con desfase:\n${r.stdout}`);
    console.log(`  ${nombre}: ok`);
  }
  const sobras = hallados(arbol, /\.(rej|orig)$/);
  if (sobras.length) throw new Error(`Sobran archivos de parche: ${sobras.join(", ")}`);
  return parches;
}

export async function parchear(arbol) {
  aplicarParches(arbol);
  cpSync(OVERLAY, arbol, { recursive: true });
  // Nada de la marca de la base: ni su fondo del .dmg ni sus iconos.
  for (const f of ["pnpm-lock.yaml", "pnpm-workspace.yaml"]) rmSync(path.join(arbol, f), { force: true });
  for (const f of ["background.png", "background@2x.png", "icon.icns", "icon.ico", "icon.svg", "icon-1024.png", "icon.html"]) rmSync(path.join(arbol, "build", f), { force: true });
  rmSync(path.join(arbol, "build", "icon.iconset"), { recursive: true, force: true });
  await escribirIconos(arbol);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const arbol = path.resolve(opcion(process.argv, "destino", path.join(TRABAJO, "omb")));
  if (!existsSync(path.join(arbol, "electron", "main.mjs"))) falla(`No hay carcasa en ${arbol}. Ejecuta antes descargar.mjs.`);
  try { await parchear(arbol); console.log(`Árbol parcheado en ${arbol}`); } catch (error) { falla(error.message); }
}
