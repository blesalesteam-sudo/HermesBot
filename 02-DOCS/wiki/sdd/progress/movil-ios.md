---
type: progress
title: Progreso — hermesBot en el iPhone
description: Qué se ha comprobado y qué solo puede verse en el iPhone de Dani.
tags: [sdd, progress]
timestamp: 2026-11-29T21:50:00Z
topic: sdd
slug: movil-ios
---

# Progreso — hermesBot en el iPhone

> El contrato es [la spec](../specs/movil-ios.md).

## Visto en esta máquina

- 2026-11-29. `npx @ericrisco/rsc@4.2.1 spec gate` de `movil-ios.md`: PASS. Cinco puntos abiertos, los cinco con tipo.
- 2026-11-29. `cd web && npm test` pasa: la dirección, el origen de la app, el pase, la cookie de la web, la conexión en vivo y la firma del aviso de Apple sin llamar a Apple.
- 2026-11-29. `cd web && npm run typecheck` pasa.
- 2026-11-29. `cd desktop && npm test` y `cd desktop && npm run typecheck` pasan. La ventana del Mac sigue entrando al servidor de prueba con la cookie.

## No se puede ver aquí

Esta máquina es Linux. No hay Xcode ni un iPhone. No se ha compilado la app, no se ha abierto el simulador y no se ha instalado en un teléfono. Eso está escrito en [README-MOVIL.md](../../../../README-MOVIL.md) para el Mac de Dani.

Tampoco se ha publicado en la tienda ni en el canal de pruebas, y no se ha creado un tag.
