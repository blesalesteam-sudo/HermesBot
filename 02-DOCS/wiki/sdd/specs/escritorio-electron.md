---
type: spec
title: Spec — Ventana del Mac (sustituida)
description: Contrato viejo de la ventana del Mac, hecho sobre la beta de web/. Queda sustituido. No se construye.
tags: [sdd, spec]
timestamp: 2026-11-29T22:20:00Z
topic: sdd
slug: escritorio-electron
status: sustituida
---

# Spec — Ventana del Mac (sustituida)

> Slug: `escritorio-electron` · Status: sustituida · Created: 2026-11-29
> Inherits: [constitution](../constitution.md) (sigue en borrador)
> La sustituye [openbot-escritorio-mac.md](openbot-escritorio-mac.md).

Este archivo existe para que el contrato viejo no se vuelva a construir. Vivía en la pull request #1, armada sobre la carpeta `web/`. Esa carpeta es la beta antigua. El contrato nuevo es el de la app real.

## Problema y por qué

El contrato viejo describía una ventana propia, al lado de la beta, con un motor que también podía vivir en el Mac. Eso ya no es el producto: la pantalla es la de OpenBot en el servidor.

## El coste de no construirlo

Construir aquel contrato repetiría la beta. El coste de dejarlo sustituido es ninguno: el contrato nuevo cubre la ventana.

## La alternativa más barata

No escribir este archivo y olvidar el nombre. Se deja escrito, marcado como sustituido, para que nadie lo retome por el título.

## Objetivos

- Que quede dicho que no se implementa.
- Que el contrato que sí vale sea el de la ventana de OpenBot.

## Fuera de alcance

- Todo lo que pedía el contrato viejo: instalador de la beta, motor local, Claude como camino de esa ventana, la carpeta `web/` y la carpeta `desktop/`.

## Usuarios y contexto

Quien lea el repositorio y encuentre el nombre antiguo. No es un contrato para Dani ni para Ezequiel.

## Qué podrá hacer el usuario

Nada de lo que este archivo describía. La ventana que sí podrá abrir está en el contrato nuevo.

## Qué resultado obtiene

Al leer este archivo, se ve que está sustituido y el enlace al contrato nuevo. No hay una pantalla que construir a partir de aquí.

## Qué debe respetar

- No se copia el comportamiento de la beta.
- No se reabre la pull request #1 como si siguiera valiendo.

## Cómo lo demuestra

1. Este archivo dice «sustituida» en su estado.
2. El contrato nuevo está al lado y es el que pasa a la fase siguiente.
3. No hay una carpeta `desktop/` nueva en esta fase.

## Comportamiento

- Camino normal: quien busque el contrato viejo llega al nuevo.
- Bordes: ninguna tarea de construcción cuelga de este slug.
- Errores: no aplica. No hay producto que falle.

## Criterios de aceptación

- Given este archivo, When se lee el estado, Then dice que está sustituido y señala el contrato nuevo.
- Given la fase 0, When se mira el árbol, Then no aparece una app de escritorio hecha sobre `web/`.

## Puntos a clarificar

- **decisión diferida** — borrar el texto de la pull request #1. Esta fase no la fusiona ni la cierra. Solo deja de usarla.
