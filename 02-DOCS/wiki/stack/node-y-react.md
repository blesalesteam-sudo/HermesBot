---
type: article
title: Node, React y la ventana
description: Qué versiones usa el chat. La constitución solo enlaza aquí.
tags: [stack]
timestamp: 2026-11-28T22:20:00Z
topic: stack
---

# Node, React y la ventana

- Node 22.
- El chat es React 18, con Vite, en `web/`.
- La ventana del Mac está en `desktop/`. Reutiliza ese chat. El proceso de la ventana no deja que la página use Node: el puente es el único camino.
- npm, con `package-lock.json` en `web/` y en `desktop/`.
- Comprobaciones: `cd web && npm run typecheck`. `cd desktop && npm test && npm run typecheck`.
- No hay un linter aparte en el repositorio. La comprobación que existe es el typecheck.
