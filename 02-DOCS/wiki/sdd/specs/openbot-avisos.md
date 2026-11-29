---
type: spec
title: Spec — Avisos de OpenBot
description: Cuándo OpenBot avisa en el Mac y en el iPhone aunque la pantalla no esté delante, y cómo se comprueba.
tags: [sdd, spec]
timestamp: 2026-11-29T22:20:00Z
topic: sdd
slug: openbot-avisos
status: aprobada
---

# Spec — Avisos de OpenBot

> Slug: `openbot-avisos` · Status: aprobada (Dani, 2026-11-29) · Created: 2026-11-29
> Inherits: [constitution](../constitution.md) (ratificada v1.0.0, 2026-11-29)

## Problema y por qué

Un bot termina, pregunta o pide permiso cuando la persona no está mirando. Sin un aviso, Dani o Ezequiel se enteran solo si vuelven a abrir la pantalla. El aviso tiene que llegar al aparato de quien corresponde, con el nombre del bot, y abrir esa conversación al tocarlo.

## El coste de no construirlo

El trabajo termina en silencio. Quien no tiene la pantalla delante no ve la pregunta ni el permiso, y el bot se queda esperando.

## La alternativa más barata

Mirar el chat de vez en cuando, o dejar el aviso solo en el WhatsApp y el Telegram que ya existen. Eso cubre a quien ya usa esos canales, pero no el icono de OpenBot en el Mac o en el iPhone. Dani ha decidido (2026-11-29) que haya los dos caminos: el icono y, además, WhatsApp o Telegram. Por eso este contrato no inventa nada para el segundo: ya está hecho (ver «Lo que ya existe»).

## Lo que ya existe y se reutiliza

Decisión de Dani, 2026-11-29: los avisos llegan al icono de OpenBot y también por WhatsApp o Telegram. Los dos caminos ya están en el código; esta spec no crea canales nuevos.

- **Icono (aviso web, Web Push):** `hermesbot-next/overlay/server/openbot-webpush.ts` (suscripciones por aparato, silencio por bot, no avisa de la conversación que se está mirando) y `overlay/server/routes/openbot-push.ts`. En pantalla: `overlay/src/components/openbot/openbot-push.ts` y `OpenbotAvisos.tsx`.
- **WhatsApp y Telegram (conversaciones privadas con los bots):** `overlay/server/canales/index.ts`. La función `aviso()` recibe el mismo aviso del servidor y lo manda a cada persona vinculada, por el canal que haya elegido (`avisosPor`), según tres categorías (`Avisos` en `canales/ajustes.ts`): `permisos` (el bot pide permiso o pregunta; se puede contestar desde el móvil), `terminadas` y `fallos`. No avisa de conversaciones que ya viajan por ese canal. Todo es de cada persona (`Persona.avisos`, `Persona.avisosPor`) y se vincula con un código de un solo uso. Ajustes: `overlay/src/components/settings/CanalesSettings.tsx`.
- **Conectores (envío real):** `overlay/server/grupos/telegram.ts` y `overlay/server/grupos/whatsapp.ts`, con la interfaz común `grupos/conector.ts` (`Conector.enviar`). WhatsApp usa Baileys, instalado aparte desde `hermesbot-next/whatsapp/`. `canales/index.ts` los usa tal cual.
- **Cableado:** el parche `hermesbot-next/patches/99zzz-bots-en-whatsapp-y-telegram.patch` hace que los avisos de la base también lleguen a `server/canales`.

Lo que sí es trabajo de la fase siguiente: comprobar que los dos caminos funcionan a la vez sin duplicarse de forma molesta, y que Ajustes los presente juntos.

## Objetivos

- Con los avisos encendidos, llega un aviso aunque OpenBot no esté delante.
- El aviso dice el bot y el principio del mensaje.
- Tocarlo abre esa conversación.
- Cada persona recibe lo suyo, y puede silenciar un bot.
- Además del icono, el aviso llega por WhatsApp o Telegram a quien lo tenga vinculado y encendido, con los bots que ya existen.
- En el iPhone, Ajustes explica que primero hay que abrir desde el icono de la pantalla de inicio.

## Fuera de alcance

- No se mandan avisos de la conversación que la persona está mirando en ese momento.
- No se usa la cuenta de Apple ni el aviso nativo de una app de la tienda.
- No se crean canales nuevos ni otro sistema de avisos: WhatsApp y Telegram son los de `server/canales` tal como están.
- No se reescribe `canales/index.ts`: solo parches pequeños si hace falta unir los dos caminos.
- No se avisa a quien no puede ver ese bot.
- No se ha comprobado en un iPhone real en la fase 0. La prueba de aparato es de la fase siguiente.

## Usuarios y contexto

Dani y Ezequiel, cada uno en su aparato (la ventana del Mac o el icono del iPhone), con los avisos encendidos en ese aparato, y si quieren también vinculados a WhatsApp o Telegram. El servidor es el mismo.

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
- WhatsApp y Telegram no se rompen: siguen funcionando como hoy (permisos, terminadas, fallos; categorías y canal elegidos por cada persona).
- Los avisos por WhatsApp o Telegram solo van a personas vinculadas; a cualquier otro número no se le escribe.
- Hace falta una prueba automática de lo que se toque (principio 6).

## Cómo lo demuestra

1. Con los avisos encendidos, se pulsa Probar y el aparato muestra el aviso. Se anota.
2. Con una conversación delante, el bot termina ahí y no sale aviso de esa conversación. En otra conversación que no está delante, sí sale.
3. Se toca el aviso y la pantalla abre esa conversación.
4. Un bot silenciado no avisa a esa persona. La otra persona, si no lo silenció, sí puede recibirlo cuando le corresponda.
5. En el iPhone abierto dentro de Safari, el ajuste explica los tres pasos y no da el interruptor por bueno hasta abrir desde el icono.
6. Con una persona vinculada por WhatsApp o Telegram y los avisos de «terminadas» encendidos, un bot termina un trabajo en otra conversación y llega el mensaje «ha terminado» con el nombre del bot por ese canal. Si pidió permiso, se puede contestar «sí» o «no» desde el móvil.
7. La fase 0 no tenía iPhone ni Mac de Dani: los pasos 1 a 6 se anotan en la fase siguiente, en sus aparatos. Lo que sí se puede mirar antes es que el texto de Ajustes dice eso.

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
- Given una persona vinculada por WhatsApp o Telegram con «terminadas» encendido, When un bot termina un trabajo en otra conversación, Then recibe por ese canal el aviso con el nombre del bot.
- Given una persona sin vincular, When un bot termina, Then no se le escribe por WhatsApp ni Telegram.
- Given Probar, When el aparato lo recibe, Then el aviso es de prueba y se ve en unos segundos.

## Puntos a clarificar

- **suposición tomada** — Dani ratificó el 2026-11-29 icono y también WhatsApp o Telegram (constitución, principio 3c). Cambia la recomendación de la fase 0, que era solo el icono. *Base:* respuesta de Dani, ratificada en la constitución. *Riesgo:* ninguno conocido; si cambia, se enmienda la constitución.
- **suposición tomada** — los dos caminos pueden llegar a la vez a la misma persona. *Base:* son sistemas separados en el código (`openbot-webpush.ts` y `canales/index.ts`). *Riesgo:* avisos duplicados; si molesta, se decide en la fase siguiente con la persona delante, sin quitar ninguno.
- **suposición tomada** — el aviso de este ciclo es el de la web, no uno de la tienda de Apple. *Base:* la constitución deja la firma de Apple fuera, y el código de avisos ya es el de la web. *Riesgo:* si en su iPhone el aviso web no entra ni desde el icono, hay que decírselo con la prueba en la mano y reabrir el canal, no darlo por hecho aquí.
- **decisión diferida** — insignia en aparatos que no la ofrecen. Se acepta que no se vea, sin buscar otro sistema.
- **área no formulable** — cuántos avisos seguidos son demasiados en un día de trabajo real. Aún no hay esa medida.
