# Progreso — ventana del Mac

Carril: ASDD. El código ya estaba; el contrato se escribió después para medirlo.

## Hecho, con prueba vista

- 2026-11-28. `cd desktop && npm test`: 9 tests, 0 fallos (sesión de Claude simulada, aviso de clave, parar el motor de prueba, conversación que se vuelve a leer).
- 2026-11-28. `cd desktop && npm run typecheck` y `cd web && npm run typecheck`: sin errores.
- 2026-11-28. Ventana abierta con el motor de prueba. En pantalla se leyó «mensaje visible» y «Esto es una respuesta simulada». Con el motor Claude y sin el programa instalado, se leyó `npm install -g @anthropic-ai/claude-code`, la línea `claude`, y el aviso de `ANTHROPIC_API_KEY`. No es el Mac de Dani.
- 2026-11-29. `cd desktop && npm test`: 20 tests, 0 fallos. Entran el permiso para siempre, la sesión solo de ese bot y esa conversación, la pregunta, el secreto fuera del hilo, la miniatura, el archivo que no sale de la carpeta, Hermes (aprobación `once`, pregunta «azul», dato privado y el trozo «listo») y Dani y Ezequiel viendo el mismo mensaje a través del puente.
- 2026-11-29. `cd desktop && npm run typecheck`, `cd web && npm run typecheck` y `cd web && npm run build`: sin errores.
- 2026-11-29. `rsc spec gate` de la spec: PASS. `rsc doctor`: healthy. Lo único pendiente es la constitución, que sigue en borrador a propósito.
- 2026-11-29. El motor de inicio pasó a ser Hermes. La sesión real de OpenAI y la de Claude no se han probado en el Mac de Dani.
- 2026-11-29. El instalador queda en `.github/workflows/release-desktop.yml`. En un Mac de GitHub construye la web y después un `.dmg` universal sin firma, y lo sube a una release si hay un tag `v*.*.*` o si se pulsa el botón. No se ha creado ningún tag ni ninguna release. El `.dmg` no se ha generado aquí: esta máquina no es un Mac. `actionlint` 1.7.7 sobre ese YAML: sin avisos.

## Decision queue

- [review-after] Q1 — la constitución sigue en borrador. La pregunta 1 está respondida (Dani y Ezequiel, motor del servidor). Faltan las preguntas 2 a 5, 02-DOCS/wiki/sdd/constitution.md, ratificar
- [review-after] Q2 — la spec se escribió después del código y la referencia visual es el chat de la web, 02-DOCS/wiki/sdd/specs/escritorio-electron.md, aprobar la spec
- [review-after] Q3 — la sesión real de OpenAI (Hermes) y la de Claude no se han probado, 02-DOCS/wiki/sdd/progress/escritorio-electron.md, prueba en el Mac de Dani
