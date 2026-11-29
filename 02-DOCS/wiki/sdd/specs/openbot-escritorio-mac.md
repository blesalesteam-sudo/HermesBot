---
type: spec
title: Spec — Ventana de OpenBot en el Mac
description: Qué debe hacer la ventana de OpenBot en el Mac de Dani y de Ezequiel, y por qué.
tags: [sdd, spec]
timestamp: 2026-11-29T22:20:00Z
topic: sdd
slug: openbot-escritorio-mac
status: aprobada
---

# Spec — Ventana de OpenBot en el Mac

> Slug: `openbot-escritorio-mac` · Status: aprobada (Dani, 2026-11-29) · Created: 2026-11-29
> Inherits: [constitution](../constitution.md) (ratificada v1.0.0, 2026-11-29)
> Sustituye a `escritorio-electron.md`, que se hizo sobre la beta antigua.

## Problema y por qué

Dani y Ezequiel usan OpenBot en el navegador, contra el servidor compartido. Quieren abrir lo mismo desde un icono del Mac, con el mismo aspecto, el mismo usuario cada uno y el mismo motor, sin depender de tener el navegador delante.

## El coste de no construirlo

Sin la ventana, el Mac solo tiene el navegador o el instalador público de la base, que lleva otro nombre, otro icono y se actualiza solo desde la casa de esos autores. El segundo camino enseña otra marca en el Dock.

## La alternativa más barata

Dejar solo la web, o anclar esa web al Dock del Mac. Cubre a las dos personas y el mismo servidor. No basta cuando se quiere un icono propio que abra siempre el servidor, con el nombre OpenBot, y que no se sustituya solo por la app de otros.

## Objetivos

- Dani abre un icono en el Mac y ve la misma pantalla que la web de OpenBot.
- Ezequiel, en su Mac, entra con su usuario y ve el mismo trabajo.
- El motor con el que habla es el del servidor: Hermes con la suscripción de OpenAI.
- El icono y el nombre de la ventana son los de OpenBot.
- Se instala arrastrando un archivo a Aplicaciones, sin firma de Apple en este ciclo.

## Fuera de alcance

- No se reescribe la pantalla. Se reutiliza la carcasa que la base ya trae.
- No se reparte el instalador público de la base, ni se deja que esa app se actualice sola desde su casa.
- No se arranca un segundo motor en el Mac. Sin servidor, la ventana dice que no llega, y no se inventa un chat local.
- No se firma ni se notariza.
- No se hace la app del iPhone en este contrato (está en `openbot-iphone.md`).
- No se toca el servidor de Railway en la fase de investigación. Conectar de verdad es la fase siguiente, y solo cuando Dani lo pida.

## Usuarios y contexto

Dani y Ezequiel, cada uno en su Mac. No programan. Ya tienen usuario en el servidor. Instalan arrastrando un archivo.

## Qué podrá hacer el usuario

Dani descarga el archivo, lo arrastra a Aplicaciones y, la primera vez, confirma la apertura que macOS pide cuando el autor no está identificado. Dentro, entra con su usuario y su contraseña. Escribe, adjunta y mira los avisos como en la web. Ezequiel hace lo mismo con su usuario. Ninguno de los dos elige un motor distinto: manda el del servidor. Cerrar la ventana no borra el trabajo del servidor.

## Qué resultado obtiene

La referencia es la web de OpenBot que ya usan, no un dibujo nuevo.

- El Dock dice OpenBot y enseña el logo de OpenBot.
- Tras entrar, la lista de bots y el chat son los del servidor, los mismos que en la web.
- Lo que escribe uno lo ve el otro sin recargar, igual que en la web.
- Si el servidor no contesta, se lee un aviso en español y no aparece un chat vacío hecho en el Mac.

## Qué debe respetar

- La web sigue abriendo, entrando y hablando con Hermes. Esta ventana no la sustituye.
- Sigue habiendo una sola suscripción, la del servidor. No se ofrece una suscripción por persona.
- El nombre y la mascota de la base no se usan como marca de este producto.
- Las reglas de la casa: parches pequeños, español, sin firma, prueba de lo que se toque.
- Decisión ratificada por Dani el 2026-11-29: la ventana abre el servidor de Railway y va sin firma de Apple (constitución, principios 3a y 12).

## Cómo lo demuestra

1. En un Mac, se abre la ventana, se entra con el usuario de Dani y se lee en el Dock el nombre OpenBot. Esa lectura se anota.
2. Desde el Mac de Ezequiel, o desde la web con su usuario, se escribe una frase. En la ventana de Dani esa frase está, sin recargar.
3. Se apaga la red o se pone una dirección imposible. La ventana enseña el aviso en español y no crea un chat local.
4. La prueba automática de lo que se haya tocado para lograr esto pasa, y se guarda la salida.
5. Este documento no exige generar el archivo instalable en la máquina donde se escribió la fase 0: esa máquina no es un Mac.

## Comportamiento

- Camino normal: icono, entrada, el mismo chat que la web.
- Bordes: dos personas a la vez; volver a abrir la ventana y seguir dentro si la sesión sigue viva; la primera apertura pide el paso extra de macOS.
- Errores: servidor caído o dirección mala, aviso en español, sin chat inventado. Una contraseña mala no entra y no dice la contraseña.

## Criterios de aceptación

- Given el archivo instalado en el Mac de Dani, When lo abre, Then el Dock muestra OpenBot y el logo de OpenBot, y la pantalla es la del servidor.
- Given Dani y Ezequiel cada uno con su usuario, When uno escribe, Then el otro ve esa frase en su ventana o en la web, sin recargar.
- Given la ventana sin camino al servidor, When se abre, Then se lee un aviso en español y no hay un historial nuevo guardado solo en ese Mac.
- Given la primera apertura de un archivo sin firma, When macOS avisa, Then se puede abrir con el paso que el propio sistema ofrece, sin una cuenta de Apple de pago.
- Given la web, When se usa como hasta ahora, Then entrar y hablar con el bot principal sigue igual.

## Puntos a clarificar

- **suposición tomada** — Dani ratificó el 2026-11-29 que la ventana abre el servidor de Railway, sin copia local, y que acepta el aviso de «desarrollador no identificado». *Base:* respuesta de Dani, ratificada en la constitución. *Riesgo:* ninguno conocido; si cambia, se enmienda la constitución.
- **suposición tomada** — la ventana carga el servidor y no un cerebro dentro del Mac. *Base:* la investigación vio que la carcasa ya puede abrir una dirección https, y el producto pide un solo servidor. *Riesgo:* si esa carga falla contra el servidor real, el primer paso de la fase 1 es precisamente probarlo, antes de empaquetar.
- **decisión diferida** — firmar con la cuenta de Apple. Fuera de este ciclo.
- **área no formulable** — qué debe pasar con una ventana que se quedó abierta mientras el servidor se actualiza. Se nota que hará falta, y todavía no está cerrado.
