---
type: spec
title: Spec — Ventana del Mac
description: Qué debe hacer la ventana personal de Dani y por qué. Sin decir cómo se programa.
tags: [sdd, spec]
timestamp: 2026-11-28T22:20:00Z
topic: sdd
slug: escritorio-electron
status: draft
---

# Spec — Ventana del Mac

> Slug: `escritorio-electron` · Status: draft · Created: 2026-11-28
> Inherits: [constitution](../constitution.md) (sigue en borrador)
> Carril: ASDD. El cambio decide quién paga la respuesta (la suscripción personal o una clave) y qué puede hacer la página con el Mac. Eso no cabe en un arreglo pequeño.

Una especificación es el contrato: qué se ve y por qué importa. No dice en qué archivos se programa.

El código de la ventana se escribió antes de instalar el arnés. No se ha tirado. Este contrato es la vara con la que se mide ese código. Dani todavía no ha aprobado el contrato.

## Problem & why

Dani habla con su agente en una web que vive fuera de su Mac y que pide, para pensar, una clave de pago por uso o el Hermes del servidor. En su Mac ya tiene la sesión de Claude, la de su suscripción. Quiere la misma conversación en una ventana de ese Mac, sin subir el historial a ningún sitio.

## Cost of not building it

Sin la ventana, cada charla personal o se queda en la web compartida o se hace en la Terminal de Claude, sin el chat que ya conoce. El historial no está en su Mac y cada respuesta puede acabar en una factura distinta de la suscripción.

## The cheapest alternative

Abrir `claude` en la Terminal y hablar allí. Cubre la suscripción y no pide una clave. No basta: no es el chat que ya usa, no guarda las conversaciones de los bots en la app, y no deja cambiar a Hermes desde Ajustes.

## Goals

- Dani abre una ventana en su Mac y escribe como en el chat que ya conoce.
- La respuesta llega poco a poco, y puede pararla.
- Si cierra y vuelve a abrir, la conversación sigue, solo en ese Mac.
- Si falta Claude o no hay sesión, la ventana lo dice en español y muestra el comando para arreglarlo.
- Puede elegir Hermes en Ajustes. Si Hermes no está, la ventana lo explica y la web sigue igual.

## Non-goals / out of scope

- No se ofrece la suscripción a otra persona ni se monta un servicio.
- No se mueve WhatsApp, Telegram, los widgets ni las copias de la web a la ventana.
- No se firma la app con una cuenta de Apple.
- No se prueba la sesión real de Claude de Dani en la máquina donde se escribió el código.
- No se borra ni se reescribe la web, salvo el enganche mínimo para que la misma pantalla hable con la ventana.

## Users & context

Dani, en su MacBook con Apple Silicon, con Claude ya instalado o a punto de instalarlo. No es programador: abre la Terminal solo para los comandos que la propia ventana le escribe. Su socio sigue en la web; esta ventana no es para él salvo que Dani lo diga al ratificar la constitución.

## What the user can do

Dani, con la ventana abierta en su Mac, puede escribir a un bot, parar la respuesta, empezar otra conversación, recuperar una anterior, y en Ajustes cambiar el motor entre Claude, Hermes y uno de prueba. Nadie más entra: no hay usuario y contraseña en la ventana. No puede, desde esta ventana, ofrecer el chat a un tercero.

## What result they get

La referencia es el chat que Dani ya usa en la web (la misma lista de bots, la misma caja de escribir, Ajustes). No hay un dibujo nuevo aprobado por él.

- Con el motor de prueba, lo que escribió aparece en el hilo y, debajo, una respuesta que cita esas palabras y avisa de que es de prueba.
- Con Claude listo, la respuesta es la de su suscripción y llega en trozos.
- Sin Claude, un recuadro en español contiene las líneas `npm install -g @anthropic-ai/claude-code` y `claude`.
- Sin sesión, el recuadro contiene la línea `claude` para entrar.
- Si el entorno trae `ANTHROPIC_API_KEY`, un aviso dice que esa clave se usaría en lugar de la suscripción.

## What it must respect

- La web de los socios sigue abriendo, entrando y hablando con Hermes. Mirado en el código que ya había y en que el typecheck de la web pasa.
- El historial de la ventana no sale del Mac.
- La página no puede leer el disco ni lanzar programas por su cuenta. Solo el proceso de la ventana lo hace, y la página le habla por un puente cerrado.
- La suscripción es personal. Está escrito en el README de la ventana y en la constitución (borrador).
- No había decisiones previas en `02-DOCS/wiki/sdd/decisions.md` cuando se escribió este contrato. El diario de abajo es el primero.

## How it proves it

1. `cd desktop && npm test` — la salida tiene que decir que los tests pasan, y entre ellos: el texto de instalar Claude, el aviso de la clave, una respuesta de prueba que se puede parar, y una conversación que se vuelve a leer del disco.
2. `cd desktop && npm run typecheck` y `cd web && npm run typecheck` — terminan sin errores.
3. Con el motor de prueba, se abre la ventana y se lee en pantalla la frase escrita y el principio de la respuesta de prueba. Esa lectura queda anotada en el diario de progreso.
4. La sesión real de Claude no forma parte de esta prueba. Queda pendiente en el Mac de Dani.

## Behaviour

- Camino normal: Dani escribe, ve su frase, ve la respuesta crecer, y al volver a abrir la ventana la conversación está.
- Bordes: una conversación vacía no se archiva al pedir una nueva. Parar a medias deja de añadir texto. Un archivo demasiado grande no se adjunta.
- Errores: si Claude no está o no hay sesión, el recuadro dice el comando y no inventa una respuesta. Si Hermes no está y Dani lo elige, el recuadro explica cómo arrancarlo y no borra nada de la web. El aviso de la clave no muestra la clave.

## Acceptance criteria

- Given la ventana con el motor de prueba, When Dani envía «hola escritorio», Then el hilo muestra esa frase y una respuesta que la cita y dice que es simulada, y al abrir de nuevo los mismos datos la respuesta sigue ahí.
- Given el motor de prueba a mitad de una respuesta, When se pide parar, Then el texto se corta antes de terminar la frase entera.
- Given que no hay Claude en el Mac, When se mira el chat con ese motor elegido, Then se leen las líneas `npm install -g @anthropic-ai/claude-code` y `claude`.
- Given Claude instalado y sin sesión, When se comprueba el motor, Then el texto pide ejecutar `claude`.
- Given `ANTHROPIC_API_KEY` en el entorno y Claude con sesión, When se comprueba el motor, Then hay un aviso que nombra `ANTHROPIC_API_KEY` y la palabra «suscripción», y el motor sigue listo.
- Given la web, When se ejecuta su typecheck, Then termina sin errores.
- Given un mensaje que no es una orden conocida, When llega al puente de la ventana, Then se ignora.

## Points to clarify

- **suposición tomada** — la referencia visual es el chat de la web, porque Dani pidió reutilizarlo y no hay un dibujo aparte. *Base:* el encargo original. *Riesgo:* si quería otra pantalla, el criterio de «la misma caja de escribir» cambia.
- **suposición tomada** — el motor de prueba se puede elegir en Ajustes, no solo existe para la máquina de desarrollo. *Base:* así Dani puede ver la ventana sin gastar la suscripción. *Riesgo:* si no lo quiere visible, se esconde y el criterio de los tres motores cambia.
- **decisión diferida** — firmar la app con una cuenta de Apple. Fuera de este ciclo; la ventana se abre con clic derecho la primera vez.
- **pregunta abierta** — ¿tu socio abre esta ventana en su Mac, con su suscripción, o solo tú? Está también en la constitución, pregunta 1.
- **área no formulable** — qué herramientas del Mac debe poder usar Claude sin preguntar y cuáles siempre preguntan. Se nota que hará falta, y todavía no está cerrado más allá de «leer no pregunta, ejecutar pregunta».
