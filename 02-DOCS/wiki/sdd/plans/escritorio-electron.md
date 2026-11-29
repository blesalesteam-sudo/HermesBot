---
type: plan
title: Plan — Ventana del Mac
description: Dónde está el código que ya cumple el contrato, y qué falta probar en el Mac de Dani.
tags: [sdd, plan]
timestamp: 2026-11-28T22:20:00Z
topic: sdd
slug: escritorio-electron
---

# Plan — Ventana del Mac

> El contrato es [la spec](../specs/escritorio-electron.md). Este plan dice dónde vive el código.
> El código se escribió antes de instalar rsc. No se ha rehecho. Se deja aquí para que el contrato y el código se lean juntos.

## Enfoque

Una ventana reutiliza la pantalla de `web/`. Un proceso aparte guarda las conversaciones y llama al motor. La página no tiene acceso al disco: solo manda órdenes por un puente.

Tres motores con la misma forma. Hermes es el de inicio, el mismo papel que en la web. Claude Code y uno de prueba se eligen en Ajustes.

## Dónde está

| Qué | Dónde |
| --- | --- |
| Ventana, puente, aislamiento | `desktop/src/main.ts`, `desktop/src/preload.ts` |
| Conversaciones en el Mac | `desktop/src/disk.ts`, `desktop/src/host.ts` |
| Motores | `desktop/src/engines/` |
| Pantalla reutilizada | `web/src/` (solo el enganche si existe el puente) |
| Cómo lo abre Dani | `README-ESCRITORIO.md` |
| Pruebas | `desktop/src/engines/engines.test.ts`, `desktop/src/host.test.ts` |

## Tareas y prueba vista

- [x] Contrato escrito y pasado por `rsc spec gate`.
- [x] La ventana arranca, el puente existe y el motor de prueba pinta la frase en pantalla. Prueba hecha el 2026-11-28 en una pantalla virtual, no en el Mac de Dani.
- [x] `npm test` y los dos typecheck pasan en esa misma máquina.
- [ ] Dani, en su Mac, con `claude` ya entrado: una respuesta de verdad, parar, cerrar y seguir la conversación. No se puede hacer aquí.

## Qué no se tocó

La web de Railway, el puente de Hermes en `hermes-core/` y los parches de `hermesbot-next/` siguen como estaban, salvo el enganche de la pantalla para detectar la ventana.
