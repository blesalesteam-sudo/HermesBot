---
type: spec
title: Spec — OpenBot en el iPhone
description: Qué debe poder hacer Dani o Ezequiel con OpenBot en el iPhone, y por qué no es una app de la tienda en este ciclo.
tags: [sdd, spec]
timestamp: 2026-11-29T22:20:00Z
topic: sdd
slug: openbot-iphone
status: aprobada
---

# Spec — OpenBot en el iPhone

> Slug: `openbot-iphone` · Status: aprobada (Dani, 2026-11-29) · Created: 2026-11-29
> Inherits: [constitution](../constitution.md) (ratificada v1.0.0, 2026-11-29)
> Sustituye a `movil-ios.md`, que se hizo sobre la beta antigua.

## Problema y por qué

En el iPhone, OpenBot se abre hoy en Safari. Dani y Ezequiel quieren un icono, la misma pantalla que la web y el mismo usuario cada uno, sin una app distinta ni una suscripción distinta.

## El coste de no construirlo

Sin el icono, el iPhone se queda en una pestaña. Los avisos con la app cerrada, que ya están escritos, no se pueden activar: el propio ajuste lo dice. La app de la tienda de la base no sirve: es de otra marca y no tenemos su código para cambiarle el nombre.

## La alternativa más barata

Añadir la web a la pantalla de inicio y abrirla desde ahí. Es la misma pantalla y el mismo servidor. Es lo que este contrato pide. Una app de la tienda cuesta la cuenta de Apple, la revisión de Apple y un programa que hoy no está en el código público de la base.

## Objetivos

- En el iPhone hay un icono OpenBot que abre la misma pantalla que la web.
- Dani y Ezequiel entran cada uno con su usuario al mismo servidor.
- El motor es el del servidor.
- Los avisos se pueden activar desde ese icono (el detalle está en `openbot-avisos.md`).
- No se publica nada en la App Store en este ciclo.

## Fuera de alcance

- No se escribe una app nativa ni se reutiliza la de la tienda de la base.
- No se paga la cuenta de Apple.
- No se promete dictado, cámara ni «compartir hacia OpenBot» desde Fotos: en nuestro código de la pantalla no están, y no se han probado en un iPhone.
- No se promete que la página siga trabajando con el teléfono bloqueado, más allá del aviso.
- No se cambia el servidor en esta fase.

## Usuarios y contexto

Dani y Ezequiel, cada uno con su iPhone y con su usuario. Abren Safari, añaden el icono y a partir de ahí entran por el icono. No instalan nada desde la tienda.

## Qué podrá hacer el usuario

Desde Safari, compartir la página y añadirla a la pantalla de inicio. Abrir OpenBot desde ese icono, entrar con su usuario y su contraseña, y usar el chat como en la web. Volver a abrir el icono y seguir en el servidor. Activar los avisos, si el teléfono lo permite, siguiendo el texto de Ajustes.

## Qué resultado obtiene

La referencia es la web de OpenBot en el teléfono, abierta a pantalla completa desde el icono, con el nombre OpenBot y el logo de OpenBot.

- El icono se llama OpenBot.
- Dentro se ve la misma lista y el mismo chat que en el ordenador, del mismo servidor.
- Lo que escribe el otro socio aparece igual que en la web.

## Qué debe respetar

- La web en el ordenador no cambia de comportamiento.
- Un solo servidor y un solo motor de inicio.
- No se usa la marca de la base.
- Si el teléfono guarda el icono aparte de Safari, pedir otra vez la contraseña es aceptable en este ciclo. Perder el historial no lo es: el historial está en el servidor.

## Cómo lo demuestra

1. En un iPhone, se añade la página a la pantalla de inicio y se abre desde el icono. Se anota el nombre del icono y que la pantalla es la de OpenBot.
2. Se entra con el usuario de Dani. Desde la web, con el usuario de Ezequiel, se escribe una frase. En el iPhone se ve.
3. Se cierra el icono y se vuelve a abrir. El historial sigue en el servidor. Si pide la contraseña, se anota, y tras entrar el historial está.
4. No hay una ficha en la App Store que revisar, porque este ciclo no publica.
5. La fase 0 no tenía un iPhone: esta prueba es de la fase siguiente, en el teléfono de Dani.

## Comportamiento

- Camino normal: icono, entrada, el mismo chat.
- Bordes: el icono y Safari pueden pedir la entrada por separado. Dos personas a la vez.
- Errores: sin red, se ve que no llega al servidor, en español, y no se finge un chat guardado solo en el teléfono.

## Criterios de aceptación

- Given Safari con la dirección del servidor, When se añade a la pantalla de inicio y se abre el icono, Then el icono dice OpenBot y la pantalla es la del servidor, sin barra de navegador.
- Given Dani en el iPhone y Ezequiel en la web, When uno escribe, Then el otro ve la frase.
- Given el icono cerrado y vuelto a abrir, When hace falta entrar otra vez, Then tras la contraseña correcta el historial del servidor sigue ahí.
- Given este ciclo, When se busca OpenBot en la App Store, Then no hay una ficha nueva nuestra.

## Puntos a clarificar

- **suposición tomada** — Dani ratificó el 2026-11-29 el icono de la pantalla de inicio (PWA), sin app nativa ni App Store (constitución, principio 3b). *Base:* respuesta de Dani, ratificada en la constitución. *Riesgo:* ninguno conocido; si cambia, se enmienda la constitución.
- **suposición tomada** — no se construye app nativa en este ciclo. *Base:* el código público de la base ya no trae la app de iPhone, y la de la tienda no es nuestra. *Riesgo:* si el icono no puede avisar en su teléfono, se reabre en el contrato de avisos, no inventando aquí una app.
- **decisión diferida** — cámara, compartir desde Fotos y dictado de Apple. No están probados. Entran en otro ciclo si Dani los pide.
- **área no formulable** — qué pasa con la sesión del icono al cabo de muchas semanas. No se conoce la duración porque esa cifra está en la base, fuera de este repositorio.
