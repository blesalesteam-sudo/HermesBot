---
type: plan
title: Plan — hermesBot en el iPhone
description: Dónde vive la app del iPhone y qué se toca del servidor.
tags: [sdd, plan]
timestamp: 2026-11-29T08:20:00Z
topic: sdd
slug: movil-ios
---

# Plan — hermesBot en el iPhone

> El contrato es [la spec](../specs/movil-ios.md). Aquí sí se dice dónde está cada pieza.

## Enfoque

La pantalla sigue siendo `web/`. Una capa fina sabe si está dentro del iPhone, recuerda la dirección y el pase, y adapta el teclado, el hueco de la cámara y los adjuntos. El proyecto que abre Xcode está en `mobile/` y carga esa pantalla ya construida. No hay un segundo chat.

El servidor acepta a la app sin cambiar la cookie de la web. Los avisos de Apple se firman solo si las variables están puestas; si no, el teléfono puede quedar apuntado y no se llama a Apple.

## Dónde está

| Qué | Dónde |
| --- | --- |
| Contrato | `02-DOCS/wiki/sdd/specs/movil-ios.md` |
| Origen de la app, dirección y pase en la conexión | `web/shared/native.ts` |
| Quién puede entrar, y el permiso del navegador de la app | `web/server/http-guard.ts`, `web/server/auth.ts`, `web/server/index.ts` |
| Avisos de Apple, apagados sin configuración | `web/server/apns.ts` |
| Sesión en el llavero y arranque del teléfono | `web/src/platform/` |
| Proyecto que abre Xcode | `mobile/` |
| Cómo lo instala Dani | `README-MOVIL.md` |
| Pruebas | `web/server/native-auth.test.ts` |

## Qué no se toca

La ventana del Mac (`desktop/`) no cambia de comportamiento. La web, abierta en el navegador, sigue entrando con la cookie y sin pase en el cuerpo de la respuesta.

## Cómo se prueba aquí

`cd web && npm test`, `cd web && npm run typecheck`, `cd desktop && npm test` y `cd desktop && npm run typecheck`. El simulador y el iPhone no se pueden abrir en esta máquina.
