# Progreso — ventana del Mac

Carril: ASDD. El código ya estaba; el contrato se escribió después para medirlo.

## Hecho, con prueba vista

- 2026-11-28. `cd desktop && npm test`: 9 tests, 0 fallos (sesión de Claude simulada, aviso de clave, parar el motor de prueba, conversación que se vuelve a leer).
- 2026-11-28. `cd desktop && npm run typecheck` y `cd web && npm run typecheck`: sin errores.
- 2026-11-28. Ventana abierta con el motor de prueba. En pantalla se leyó «mensaje visible» y «Esto es una respuesta simulada». Con el motor Claude y sin el programa instalado, se leyó `npm install -g @anthropic-ai/claude-code`, la línea `claude`, y el aviso de `ANTHROPIC_API_KEY`. No es el Mac de Dani.

## Decision queue

- [review-after] Q1 — la constitución sigue en borrador y las cinco preguntas están al final, 02-DOCS/wiki/sdd/constitution.md, ratificar
- [review-after] Q2 — la spec se escribió después del código y la referencia visual es el chat de la web, 02-DOCS/wiki/sdd/specs/escritorio-electron.md, aprobar la spec
- [review-after] Q3 — la sesión real de Claude no se ha probado, 02-DOCS/wiki/sdd/progress/escritorio-electron.md, prueba en el Mac de Dani
