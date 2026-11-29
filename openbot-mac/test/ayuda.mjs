// Ayudas comunes de las pruebas. No es una prueba (no acaba en .test.mjs).
// Descargar la carcasa tarda unos 15 s, así que se hace una sola vez y se comparte entre archivos de prueba
// (node --test los lanza en procesos distintos): la carpeta de caché se rellena bajo un cerrojo y se publica con un
// `rename`, de modo que nadie lee un árbol a medias. El árbol parcheado se invalida solo si cambian parches, overlay o scripts.
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { RAIZ_MAC, TRABAJO, leerFijado } from "../scripts/lib.mjs";
import { descargar } from "../scripts/descargar.mjs";
import { parchear } from "../scripts/parchear.mjs";

export const CACHE = path.join(TRABAJO, "pruebas");
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

function huella(carpetas) {
  const h = createHash("sha256");
  const recorre = (c) => {
    for (const n of readdirSync(c).sort()) {
      const r = path.join(c, n);
      if (statSync(r).isDirectory()) recorre(r); else { h.update(r.slice(RAIZ_MAC.length)); h.update(readFileSync(r)); }
    }
  };
  carpetas.forEach(recorre);
  return h.digest("hex").slice(0, 12);
}

async function unaVez(nombre, construir) {
  const final = path.join(CACHE, nombre);
  mkdirSync(CACHE, { recursive: true });
  const cerrojo = `${final}.cerrojo`;
  for (let intento = 0; intento < 1200; intento++) {
    if (existsSync(final)) return final;
    try {
      mkdirSync(cerrojo);
    } catch {
      // Otro proceso lo está construyendo; un cerrojo de más de 10 minutos se da por abandonado.
      try { if (Date.now() - statSync(cerrojo).mtimeMs > 600_000) rmSync(cerrojo, { recursive: true, force: true }); } catch {}
      await dormir(500);
      continue;
    }
    try {
      if (existsSync(final)) return final;
      const tmp = `${final}.tmp-${process.pid}`;
      rmSync(tmp, { recursive: true, force: true });
      await construir(tmp);
      renameSync(tmp, final);
      return final;
    } finally { rmSync(cerrojo, { recursive: true, force: true }); }
  }
  throw new Error(`Se agotó la espera por ${nombre}.`);
}

/** El commit fijado, tal cual se descarga (con su .git). Solo lectura: quien quiera modificarlo, que lo copie. */
export const arbolLimpio = () => unaVez(`limpio-${leerFijado().commit.slice(0, 12)}`, async (tmp) => { descargar({ destino: tmp, ...leerFijado() }); });

/** Una copia nueva y modificable del árbol limpio. */
export async function copiaDelLimpio(destino) {
  cpSync(await arbolLimpio(), destino, { recursive: true });
  return destino;
}

/** El árbol con parches, overlay e iconos (lo que construye el CI). Solo lectura. */
export async function arbolParcheado() {
  const clave = huella([path.join(RAIZ_MAC, "patches"), path.join(RAIZ_MAC, "overlay"), path.join(RAIZ_MAC, "scripts")]);
  return unaVez(`parcheado-${leerFijado().commit.slice(0, 12)}-${clave}`, async (tmp) => { await copiaDelLimpio(tmp); await parchear(tmp); });
}

export const leer = (...partes) => readFileSync(path.join(...partes), "utf8");

/** Valor de una clave de primer nivel de un YAML sencillo (`clave: valor`), o undefined si no está. Sin dependencias. */
export function claveYaml(texto, clave) {
  const m = new RegExp(`^${clave}:[ \\t]*(.*)$`, "m").exec(texto);
  return m ? m[1].replace(/\s+#.*$/, "").trim().replace(/^["']|["']$/g, "") : undefined;
}
