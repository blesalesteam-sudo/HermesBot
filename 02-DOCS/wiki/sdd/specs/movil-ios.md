---
type: spec
title: Spec — App del iPhone (sustituida)
description: Contrato viejo de una app de iPhone sobre la beta de web/. Queda sustituido. No se construye.
tags: [sdd, spec]
timestamp: 2026-11-29T22:20:00Z
topic: sdd
slug: movil-ios
status: sustituida
---

# Spec — App del iPhone (sustituida)

> Slug: `movil-ios` · Status: sustituida · Created: 2026-11-29
> Inherits: [constitution](../constitution.md) (sigue en borrador)
> La sustituye [openbot-iphone.md](openbot-iphone.md).

Este archivo existe para que el contrato viejo no se vuelva a construir. Vivía en la pull request #2, armada sobre la carpeta `web/` y sobre la ventana de la pull request #1. Esa base no es la app real.

## Problema y por qué

El contrato viejo envolvía la beta en una app de iPhone y preparaba avisos de Apple apagados. El producto de ahora es el icono de la pantalla de inicio de la app real, sin cuenta de Apple en este ciclo.

## El coste de no construirlo

Construir aquel contrato publicaría una app de la beta. El coste de dejarlo sustituido es ninguno: el contrato nuevo cubre el iPhone.

## La alternativa más barata

No escribir este archivo. Se deja marcado como sustituido para que el nombre no se retome.

## Objetivos

- Que quede dicho que no se implementa.
- Que el contrato que sí vale sea el del iPhone de OpenBot.

## Fuera de alcance

- Todo lo que pedía el contrato viejo: envolver la beta, el pase de la app nativa, los avisos de Apple y publicar en un iPhone de prueba.

## Usuarios y contexto

Quien lea el repositorio y encuentre el nombre antiguo. No es un contrato para Dani ni para Ezequiel.

## Qué podrá hacer el usuario

Nada de lo que este archivo describía. Lo que sí podrá hacer en el iPhone está en el contrato nuevo.

## Qué resultado obtiene

Al leer este archivo, se ve que está sustituido y el enlace al contrato nuevo. No hay una app de iPhone que construir a partir de aquí.

## Qué debe respetar

- No se copia el comportamiento de la beta.
- No se reabre la pull request #2 como si siguiera valiendo.

## Cómo lo demuestra

1. Este archivo dice «sustituida» en su estado.
2. El contrato nuevo está al lado y es el que pasa a la fase siguiente.
3. No hay un proyecto de app de iPhone nuevo en esta fase.

## Comportamiento

- Camino normal: quien busque el contrato viejo llega al nuevo.
- Bordes: ninguna tarea de construcción cuelga de este slug.
- Errores: no aplica. No hay producto que falle.

## Criterios de aceptación

- Given este archivo, When se lee el estado, Then dice que está sustituido y señala el contrato nuevo.
- Given la fase 0, When se mira el árbol, Then no aparece una app de iPhone hecha sobre `web/`.

## Puntos a clarificar

- **decisión diferida** — cerrar la pull request #2. Esta fase no la cierra. Solo deja de usarla.
