---
type: spec
title: Spec — Avisos de OpenBot
description: Cuándo OpenBot avisa en el Mac y en el iPhone aunque la pantalla no esté delante, y cómo se comprueba.
tags: [sdd, spec]
timestamp: 2026-11-29T22:20:00Z
topic: sdd
slug: openbot-avisos
status: draft
---

# Spec — Avisos de OpenBot

> Slug: `openbot-avisos` · Status: draft · Created: 2026-11-29
> Inherits: [constitution](../constitution.md) (sigue en borrador)

## Problema y por qué

Un bot termina, pregunta o pide permiso cuando la persona no está mirando. Sin un aviso, Dani o Ezequiel se enteran solo si vuelven a abrir la pantalla. El aviso tiene que llegar al aparato de quien corresponde, con el nombre del bot, y abrir esa conversación al tocarlo.

## El coste de no construirlo

El trabajo termina en silencio. Quien no tiene la pantalla delante no ve la pregunta ni el permiso, y el bot se queda esperando.

## La alternativa más barata

Mirar el chat de vez en cuando, o leer el WhatsApp y el Telegram que ya existen para hablar con los bots. Eso cubre a quien ya usa esos canales. No cubre el icono de OpenBot en el Mac o en el iPhone, que es donde este contrato pone el aviso. Dejar el aviso solo en esos canales queda como pregunta para Dani, no como el camino de este contrato.

## Objetivos

- Con los avisos encendidos, llega un aviso aunque OpenBot no esté delante.
- El aviso dice el bot y el principio del mensaje.
- Tocarlo abre esa conversación.
- Cada persona recibe lo suyo, y puede silenciar un bot.
- En el iPhone, Ajustes explica que primero hay que abrir desde el icono de la pantalla de inicio.

## Fuera de alcance

- No se mandan avisos de la conversación que la persona está mirando en ese momento.
- No se usa la cuenta de Apple ni el aviso nativo de una app de la tienda.
- No se apaga el camino de WhatsApp y Telegram: sigue como está. Este contrato no lo convierte en el aviso principal.
- No se avisa a quien no puede ver ese bot.
- No se ha comprobado en un iPhone real en la fase 0. La prueba de aparato es de la fase siguiente.

## Usuarios y contexto

Dani y Ezequiel, cada uno en su aparato (la ventana del Mac o el icono del iPhone), con los avisos encendidos en ese aparato. El servidor es el mismo.

## Qué podrá hacer el usuario

En Ajustes, encender «Avisos en este aparato» y pulsar «Probar». Silenciar un bot para no recibir los suyos. Tocar un aviso y caer en esa conversación. En el iPhone, si todavía está en Safari y no en el icono, leer los tres pasos y no poder encenderlos todavía.

## Qué resultado obtiene

La referencia es el ajuste que ya está escrito en la pantalla, más un aviso del sistema con el nombre del bot.

- El de prueba llega al aparato donde se pulsó Probar.
- Un aviso de trabajo no llega si esa conversación está delante.
- Los de un mismo bot no se amontonan: el nuevo sustituye al anterior.
- La insignia del icono cuenta bots con algo nuevo, en los aparatos que saben mostrarla.

## Qué debe respetar

- El aviso va a quien escribió en esa conversación. Si nadie escribió (una tarea sola, un mensaje por su cuenta), va a quienes ven el bot.
- No se manda el aviso a un servicio distinto del aviso web del navegador. No hay una cuenta de avisos de pago en este ciclo.
- El texto del aviso está en español cuando el mensaje lo está.
- WhatsApp y Telegram no se rompen: siguen pudiendo llevar su propio recado, como hasta ahora.

## Cómo lo demuestra

1. Con los avisos encendidos, se pulsa Probar y el aparato muestra el aviso. Se anota.
2. Con una conversación delante, el bot termina ahí y no sale aviso de esa conversación. En otra conversación que no está delante, sí sale.
3. Se toca el aviso y la pantalla abre esa conversación.
4. Un bot silenciado no avisa a esa persona. La otra persona, si no lo silenció, sí puede recibirlo cuando le corresponda.
5. En el iPhone abierto dentro de Safari, el ajuste explica los tres pasos y no da el interruptor por bueno hasta abrir desde el icono.
6. La fase 0 no tenía iPhone ni Mac de Dani: los pasos 1 a 5 se anotan en la fase siguiente, en sus aparatos. Lo que sí se puede mirar antes es que el texto de Ajustes dice eso.

## Comportamiento

- Camino normal: aviso, toque, conversación.
- Bordes: varios bots; uno silenciado; la misma persona en dos aparatos; el de prueba.
- Errores: permiso denegado, se explica cómo reabrirlo, en español. Si Probar no llega a ningún aparato, se dice que no llegó y que vuelva a encenderlos. No se muestra ninguna clave.

## Criterios de aceptación

- Given los avisos encendidos y OpenBot cerrado, When un bot termina un trabajo que esa persona no está mirando, Then el aparato muestra un aviso con el nombre del bot y el principio del mensaje.
- Given ese aviso, When se toca, Then se abre esa conversación.
- Given la conversación delante, When el bot termina ahí, Then no sale un aviso de esa conversación.
- Given un bot silenciado por Dani, When ese bot termina, Then Dani no recibe el aviso de ese bot.
- Given el iPhone en Safari, sin el icono, When se abre el ajuste, Then se leen los tres pasos y no queda activado.
- Given Probar, When el aparato lo recibe, Then el aviso es de prueba y se ve en unos segundos.

## Puntos a clarificar

- **pregunta abierta** — ¿Dani quiere, además del icono, que el mismo aviso llegue por WhatsApp o Telegram?
- **suposición tomada** — el aviso de este ciclo es el de la web, no uno de la tienda de Apple. *Base:* la constitución deja la firma de Apple fuera, y el código de avisos ya es el de la web. *Riesgo:* si en su iPhone el aviso web no entra ni desde el icono, hay que decírselo con la prueba en la mano y reabrir el canal, no darlo por hecho aquí.
- **decisión diferida** — insignia en aparatos que no la ofrecen. Se acepta que no se vea, sin buscar otro sistema.
- **área no formulable** — cuántos avisos seguidos son demasiados en un día de trabajo real. Aún no hay esa medida.
