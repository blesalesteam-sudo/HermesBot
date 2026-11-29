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

Dani y Ezequiel hablan con sus bots en una web. El motor de esa web es Hermes, con la suscripción de OpenAI. Quieren la misma pantalla en una ventana del Mac. Si conectan el servidor, es el mismo chat y el mismo motor. Si no hay servidor, la ventana arranca también con Hermes y guarda la conversación en el Mac. Claude Code es otra opción de esa ventana, no el motor de inicio.

## Cost of not building it

Sin la ventana, el chat compartido solo se abre en el navegador. En el Mac no hay una ventana que arranque con el mismo motor y, sin servidor, no queda una copia de la conversación en ese ordenador.

## The cheapest alternative

Dejar solo la web. Cubre a las dos personas y el motor Hermes. No basta cuando uno quiere la ventana en el Mac sin depender del navegador, ni cuando no hay servidor y la conversación tiene que quedarse en ese Mac.

## Goals

- Dani abre una ventana en su Mac y escribe como en el chat que ya conoce.
- El motor con el que arranca es Hermes, el mismo papel que en la web (allí va con la suscripción de OpenAI). Claude Code y el de prueba se eligen aparte.
- La respuesta llega poco a poco, se puede parar, y si Hermes pide permiso o hace una pregunta, la tarjeta espera la respuesta de verdad.
- Dani y Ezequiel, cada uno en su Mac, entran con su usuario al servidor y ven el mismo chat a la vez. El motor de ese modo es el del servidor.
- Sin servidor, la ventana sigue en el Mac y guarda la conversación allí.
- Si falta el motor elegido, la ventana lo dice en español y muestra el comando para arreglarlo.
- Dani y Ezequiel instalan la ventana sin Terminal: descargan un `.dmg` de la release, lo arrastran a Aplicaciones y, la primera vez, lo abren con clic derecho o desde Privacidad y seguridad. El archivo vale para el chip Apple y para Intel, y no está firmado.

## Non-goals / out of scope

- No se ofrece una suscripción personal a otra persona ni se monta un servicio nuevo. Conectados al servidor, no hay una suscripción distinta por persona: manda el motor del servidor.
- En la ventana local no se programan rutinas. En el servidor siguen como en la web.
- WhatsApp, Telegram, los widgets y las copias no se rehacen en local: al estar conectados al servidor funcionan como en la web; en local se dice que son solo de la web.
- No se firma ni se notariza la app. El sitio donde iría la cuenta de Apple de 99 € queda escrito, sin secretos y sin activarlo.
- No se prueba la sesión real de Claude ni la de OpenAI de Dani en la máquina donde se escribió el código.
- No se borra ni se reescribe la web, salvo el enganche mínimo para que la misma pantalla hable con la ventana o con el servidor.

## Users & context

Dani y Ezequiel, cada uno en su Mac. No programan. Instalan arrastrando el archivo a Aplicaciones. Abren la Terminal solo para los comandos que les escribe la propia ventana. En el servidor cada uno entra con su usuario y ve el mismo chat. En local, sin servidor, la ventana es de ese Mac.

## What the user can do

Con la ventana en local, Dani escribe a un bot, para la respuesta, empieza otra conversación y en Ajustes elige Hermes (el de inicio), Claude Code o el de prueba. Si Hermes pide permiso, puede permitirlo una vez, solo en esa conversación de ese bot, o para siempre en ese Mac. Si hace una pregunta o pide un dato privado, la respuesta que se escribe llega al motor y no se tira.

Con la ventana conectada al servidor, Dani o Ezequiel ponen la dirección, entran con su usuario y su contraseña, y a partir de ahí hacen lo mismo que en la web: el mismo chat, la misma presencia y, en Inteligencia, las mismas cuentas y modelos. Cada uno cierra su sesión en su Mac.

Para tener la ventana, descargan el instalador de la release, lo arrastran a Aplicaciones y la primera vez confirman la apertura. No escriben comandos para instalar.

## What result they get

La referencia es el chat que Dani ya usa en la web (la misma lista de bots, la misma caja de escribir, Ajustes). No hay un dibujo nuevo aprobado por él.

- Al abrir por primera vez, el motor marcado es Hermes, no Claude.
- Con el motor de prueba, lo que escribió aparece en el hilo y, debajo, una respuesta que cita esas palabras y avisa de que es de prueba. Una foto adjunta se ve en pequeño. Un archivo que el bot deja dentro de la carpeta de la app se puede abrir, y no se puede pedir un archivo de fuera de esa carpeta.
- Con Hermes listo, la respuesta llega en trozos. Una petición de permiso o una pregunta se queda a la vista hasta que se contesta.
- Con Claude elegido y listo, la respuesta es la de esa suscripción y llega en trozos. Sin Claude, el recuadro contiene `npm install -g @anthropic-ai/claude-code` y `claude`. Sin sesión, contiene `claude`. Si hay `ANTHROPIC_API_KEY`, un aviso dice que esa clave se usaría en lugar de la suscripción.
- Conectados al servidor, los dos ven el mensaje del otro sin recargar, y Ajustes → Inteligencia habla con el servidor como la web.
- Si la ventana está detrás de otra o tapada cuando el bot termina, sale un aviso del sistema. Si está delante, no.

## What it must respect

- La web de los socios sigue abriendo, entrando y hablando con Hermes. Mirado en el código que ya había y en que el typecheck de la web pasa.
- Sin servidor, el historial se queda en el Mac. Conectados, el historial es el del servidor, el mismo que la web.
- La página no puede leer el disco ni lanzar programas por su cuenta. Solo el proceso de la ventana lo hace, y la página le habla por un puente cerrado.
- La suscripción de Claude, cuando se usa, no se comparte. El chat de los dos usa el motor del servidor.
- Las rutinas no se inventan en local.
- No había decisiones previas en `02-DOCS/wiki/sdd/decisions.md` cuando se escribió este contrato. El diario de abajo es el primero.

## How it proves it

1. `cd desktop && npm test` — la salida tiene que decir que los tests pasan, y entre ellos: el texto de instalar Claude, el aviso de la clave, una respuesta de prueba que se puede parar, y una conversación que se vuelve a leer del disco.
2. `cd desktop && npm run typecheck` y `cd web && npm run typecheck` — terminan sin errores.
3. Con el motor de prueba, se abre la ventana y se lee en pantalla la frase escrita y el principio de la respuesta de prueba. Esa lectura queda anotada en el diario de progreso.
4. La sesión real de OpenAI y la de Claude no forman parte de esta prueba. Quedan pendientes en el Mac de Dani. El permiso, la pregunta y los trozos de Hermes se prueban con un enchufe fingido.
5. El archivo del instalador se revisa con el comprobador de workflows. El `.dmg` en sí lo construye un Mac de GitHub cuando Dani publica; esta máquina no es un Mac y no lo genera.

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
- Given una tarjeta de permiso, When se permite para siempre, Then al volver a abrir los datos esa herramienta ya no pregunta, y si solo se permite en esta conversación, otro bot o una conversación nueva sí preguntan.
- Given una pregunta o un dato privado, When se escribe la respuesta, Then el motor la recibe tal cual. El dato privado no se copia en el hilo.
- Given una imagen con miniatura, When se envía, Then el mensaje guarda esa miniatura. Given un archivo del bot dentro de la carpeta de la app, When termina la respuesta, Then el mensaje tiene una dirección que no sale de esa carpeta. Una dirección con `..` no abre nada.
- Given la ventana sin foco, When el bot termina una respuesta, Then corresponde avisar. Given la ventana delante, When termina, Then no corresponde.
- Given dos personas en el servidor de prueba, When una escribe, Then la otra recibe el mismo mensaje. Given la ventana puenteada a ese servidor, When entra con su usuario, Then también lo recibe.
- Given Ajustes en local, When se abre Aplicaciones, Widgets, Capturador o Copias, Then se lee que es solo de la web. En Capacidades y en Rutinas se lee que en local mandan los MCP y las habilidades de `.claude`. En la web, sin motor de escritorio, esas pantallas siguen como estaban.
- Given un tag `v0.1.0` o el botón de publicar con `0.1.0`, When el trabajo termina, Then la release tiene un `.dmg` que sirve para el chip Apple y para Intel, construido después de la web, y sin firma.
- Given Dani o Ezequiel con ese archivo, When instalan, Then lo arrastran a Aplicaciones y la primera apertura es clic derecho → Abrir, o Ajustes del Sistema → Privacidad y seguridad → Abrir igualmente. No usan la Terminal.

## Points to clarify

- **suposición tomada** — la referencia visual es el chat de la web, porque Dani pidió reutilizarlo y no hay un dibujo aparte. *Base:* el encargo original. *Riesgo:* si quería otra pantalla, el criterio de «la misma caja de escribir» cambia.
- **suposición tomada** — el motor de prueba se puede elegir en Ajustes, no solo existe para la máquina de desarrollo. *Base:* así Dani puede ver la ventana sin gastar la suscripción. *Riesgo:* si no lo quiere visible, se esconde y el criterio de los tres motores cambia.
- **decisión diferida** — firmar y notarizar con la cuenta de Apple de 99 €. Fuera de este ciclo. El sitio queda comentado, sin secretos. Mientras tanto la ventana se abre con clic derecho la primera vez, o con Abrir igualmente.
- **suposición tomada** — Dani y Ezequiel comparten el servidor; ninguno lleva su propia suscripción dentro de ese modo. *Base:* corrección del 2026-11-29. *Riesgo:* si más adelante quieren otra cosa, este criterio se reabre. No se implementa una suscripción por persona.
- **área no formulable** — qué herramientas del Mac debe poder usar Claude sin preguntar y cuáles siempre preguntan. Se nota que hará falta, y todavía no está cerrado más allá de «leer no pregunta, ejecutar pregunta».
