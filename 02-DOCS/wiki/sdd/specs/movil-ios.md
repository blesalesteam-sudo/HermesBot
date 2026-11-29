---
type: spec
title: Spec — hermesBot en el iPhone
description: Qué debe hacer la app del iPhone y por qué. Sin decir cómo se programa.
tags: [sdd, spec]
timestamp: 2026-11-29T08:20:00Z
topic: sdd
slug: movil-ios
status: draft
---

# Spec — hermesBot en el iPhone

> Slug: `movil-ios` · Status: draft · Created: 2026-11-29
> Inherits: [constitution](../constitution.md) (sigue en borrador)
> Carril: ASDD. La app guarda la sesión de cada persona y entra al servidor compartido desde un origen distinto al de la web. Eso no cabe en un arreglo pequeño.

Una especificación es el contrato: qué se ve y por qué importa. No dice en qué archivos se programa.

## Problem & why

Dani y Ezequiel ya hablan con los bots en la web y, en el Mac, en la ventana. En el iPhone solo tienen el navegador. Quieren la misma conversación, con su usuario, en una app. El motor sigue siendo el del servidor compartido: Hermes con la suscripción de OpenAI. No hay una suscripción distinta por persona.

## Cost of not building it

Sin la app, el iPhone se queda en el navegador. La sesión, los avisos con la app cerrada, la cámara y el teclado dependen de lo que Safari deje hacer ese día. No hay un icono propio ni una instalación que Dani pueda repetir.

## The cheapest alternative

Seguir con la web instalada en la pantalla de inicio. Cubre el chat y el mismo motor. No basta: Dani pidió una app del iPhone, con la sesión guardada en el teléfono, la cámara, el teclado y los avisos del sistema, y un camino escrito para instalarla con la cuenta gratuita de Apple y, más adelante, con la de pago.

## Goals

- Dani abre hermesBot en su iPhone y ve la misma pantalla que ya usa en la web y en la ventana del Mac.
- La primera vez indica la dirección del servidor compartido y entra con su usuario. La sesión se recuerda en el teléfono, en un sitio que las otras apps no leen.
- El chat llega poco a poco, hay hilos, adjuntos (cámara, fotos y archivos), miniaturas, tarjetas de permiso y de pregunta, ajustes, archivos del bot y avisos.
- La pantalla respeta el hueco de la cámara, la barra de abajo, el teclado, el gesto de volver, un panel lateral que se desliza, botones cómodos al dedo, el modo oscuro, un icono y una pantalla de arranque.
- Cuando el bot termina o pide algo y la app no está delante, puede salir un aviso del sistema. Eso queda preparado y apagado hasta que exista la cuenta de Apple de pago: sin esa cuenta no se promete el aviso.
- Lo que solo existe en el Mac (Claude Code en ese ordenador y los archivos de ese Mac) no se ofrece en el iPhone, o se dice que ahí no está, y el resto sigue funcionando.
- Dani, que no programa, puede abrir el proyecto en su Mac, probarlo en el simulador e instalarlo en su iPhone con la cuenta gratuita. El paso a la prueba de la tienda, cuando paguen la cuenta, está escrito y no se ejecuta aquí.

## Non-goals / out of scope

- No se publica en la tienda ni en el canal de pruebas de Apple. No se crea un tag ni una release.
- No se paga ni se configura la cuenta de desarrollador de 99 €. El sitio de los avisos del sistema queda escrito, sin secretos y sin activarlo.
- No hay motor dentro del iPhone. Sin servidor, la app no inventa una conversación local ni usa Claude Code.
- No se reescribe la pantalla. La web y la ventana del Mac siguen igual, salvo el permiso mínimo del servidor para que la app entre con su usuario.
- No hay una suscripción por persona. Conectados, manda el motor del servidor.
- No se prueba la sesión real de Dani ni la de Ezequiel en la máquina donde se escribe el código: esa máquina no es un Mac y no puede instalar la app en un iPhone.

## Users & context

Dani y Ezequiel, cada uno con su iPhone y su usuario del servidor compartido. No programan. La dirección del servidor es la misma que ya abren en el navegador. En el Mac, Dani abre el proyecto con Xcode para instalar la app. La cuenta gratuita de Apple caduca a los 7 días; la de pago queda para más adelante.

## What the user can do

Dani instala la app, escribe la dirección del servidor y entra con su usuario y su contraseña. A partir de ahí hace lo mismo que en la web: escribir, parar, cambiar de conversación, adjuntar una foto de la cámara o del carrete o un archivo, contestar una tarjeta de permiso (una vez, en esta conversación, o para siempre) o una pregunta, abrir ajustes y los archivos del bot, y cambiar el modo claro u oscuro.

Puede cerrar la sesión en ese iPhone sin cerrar la de Ezequiel. Puede cambiar la dirección del servidor. Si el bot termina o pide algo con la app en segundo plano, el aviso del sistema solo llega cuando la cuenta de Apple de pago esté configurada en el servidor; hasta entonces la app lo dice en español.

No puede elegir Claude Code ni leer los archivos del Mac desde el iPhone.

## What result they get

La referencia es el chat que Dani ya usa en la web y en la ventana del Mac. No hay un dibujo nuevo.

- Sin dirección guardada, se ve el formulario de la dirección y no el chat.
- Con la dirección bien y el usuario bien, se ve el mismo chat. La próxima vez que abre la app no vuelve a pedir la contraseña.
- Con la contraseña mal, se lee que no es correcta y no se entra.
- Con la dirección inalcanzable, se lee que no hay conexión y no se borra lo ya escrito.
- Una foto adjunta se ve en pequeño. Un archivo del bot se puede abrir.
- Si el iPhone pide permiso para la cámara o las fotos, el texto del sistema está en español.
- En Ajustes se lee que Claude Code y los archivos del Mac no están en el iPhone.
- Con la cuenta gratuita, los avisos con la app cerrada se explican como pendientes de la cuenta de pago. Con la cuenta configurada en el servidor, el teléfono queda apuntado para recibirlos.
- La ventana del Mac y la web siguen entrando como hasta ahora: la web no recibe en la respuesta de entrada el pase que usa la app.

## What it must respect

- La web de los socios sigue abriendo, entrando y hablando con Hermes. La ventana del Mac sigue con su puente y sus motores. Mirado en que sus pruebas y su typecheck pasan.
- El pase de la app es el de esa persona, no una clave nueva guardada en el repositorio. La contraseña no se guarda: se guarda la sesión.
- Un origen que no sea la propia web ni la app del teléfono no puede entrar ni abrir sesión.
- La sesión de la web sigue siendo la cookie de siempre. El pase en el cuerpo de la respuesta solo sale cuando entra la app.
- Las decisiones ya escritas: Hermes es el motor del servidor, Dani y Ezequiel comparten ese motor, y no hay una suscripción por persona. Están en el diario del 2026-11-29.
- Los avisos del navegador que ya existen no se apagan.

## How it proves it

1. `cd web && npm test` — tiene que decir que pasan las pruebas del pase de la app, del origen permitido, de la dirección del servidor y de la firma del aviso de Apple sin hablar con Apple.
2. `cd web && npm run typecheck` y `cd desktop && npm test` y `cd desktop && npm run typecheck` — terminan sin errores. La ventana del Mac no cambia de comportamiento.
3. La app del iPhone no se compila en esta máquina: no es un Mac. La prueba en el simulador y en el iPhone de Dani queda escrita en `README-MOVIL.md` y pendiente en el diario de progreso.
4. No se publica nada en la tienda ni se crea una release.

## Behaviour

- Camino normal: Dani indica la dirección, entra, ve su frase, ve la respuesta crecer, cierra la app y al volver sigue dentro.
- Bordes: una dirección sin protocolo se entiende como dirección segura. Una sesión vieja, tras cambiar la contraseña, vuelve a pedir la entrada. Cerrar sesión olvida el pase y no olvida la dirección.
- Errores: si el servidor rechaza la sesión, se vuelve a la entrada y no se enseña el pase. Si faltan los avisos de Apple, se dice en español y el chat sigue.

## Acceptance criteria

- Given la app sin dirección guardada, When Dani la abre, Then ve el campo de la dirección y no el chat.
- Given una dirección que no responde, When continúa, Then lee que no hay conexión.
- Given la dirección del servidor y un usuario correcto, When entra, Then ve el chat y, al abrir de nuevo, sigue dentro sin escribir la contraseña.
- Given un usuario o una contraseña incorrectos, When entra, Then lee que no son correctos y no ve el chat.
- Given la app, When el bot responde en trozos, Then el texto crece en el hilo. Given una tarjeta de permiso o una pregunta, When contesta, Then el servidor recibe esa contestación.
- Given la app, When adjunta una foto de la cámara, una del carrete o un archivo, Then el mensaje lo lleva y la foto se ve en pequeño.
- Given el teclado abierto, When escribe, Then la caja de escribir sigue a la vista. Given el hueco de la cámara, When mira la pantalla, Then el texto no queda debajo.
- Given un chat abierto, When hace el gesto de volver, Then vuelve a la lista de bots.
- Given la app, When abre Ajustes, Then no puede elegir Claude Code ni los archivos del Mac, y se lee que eso no está en el iPhone. El modo oscuro se puede cambiar.
- Given la cuenta de Apple gratuita, When mira los avisos, Then se lee que con la app cerrada llegarán al configurar la cuenta de pago. Given el servidor sin esa configuración, When el teléfono se apunta, Then el servidor lo guarda y no intenta hablar con Apple.
- Given un origen que no es la web ni la app, When intenta entrar, Then el servidor lo rechaza.
- Given la entrada desde el navegador, When acierta el usuario, Then la respuesta no incluye el pase de la app y la cookie de siempre sigue valiendo.
- Given la entrada desde la app, When acierta el usuario, Then la respuesta incluye el pase y, con ese pase, la conexión en vivo recibe el saludo.
- Given la web y la ventana del Mac, When se ejecutan su typecheck y las pruebas de la ventana, Then terminan sin errores.
- Given esta máquina, When se termina el trabajo, Then no hay una app compilada para el iPhone ni una publicación en la tienda.

## Points to clarify

- **suposición tomada** — la referencia visual es el chat de la web y de la ventana, porque Dani pidió la misma experiencia y no hay un dibujo aparte. *Base:* el encargo. *Riesgo:* si quería otra pantalla, el criterio de «la misma caja de escribir» cambia.
- **suposición tomada** — en el iPhone solo existe el modo de servidor compartido. *Base:* el encargo lo dice así, y Claude Code solo tiene sentido en el Mac. *Riesgo:* si más adelante quiere un modo sin servidor en el teléfono, este criterio se reabre.
- **suposición tomada** — la sesión se guarda en el llavero del iPhone y la contraseña no se guarda. *Base:* el encargo pide un almacenamiento seguro. *Riesgo:* si el llavero no deja leer la sesión tras reinstalar, Dani vuelve a entrar; el chat del servidor no se pierde.
- **decisión diferida** — cuenta de Apple de pago, avisos reales, canal de pruebas y tienda. Fuera de este ciclo. El sitio queda escrito, sin secretos y sin activarlo.
- **área no formulable** — los textos exactos que Xcode enseña al firmar con la cuenta gratuita cambian con la versión de Xcode. Se nota que hará falta revisarlos en el Mac de Dani.
