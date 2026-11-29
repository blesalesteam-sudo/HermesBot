---
type: article
title: La ventana del Mac
description: Qué hace la app de escritorio y qué se decidió.
tags: [producto, escritorio]
timestamp: 2026-11-28T22:20:00Z
topic: producto
---

# La ventana del Mac

Dani abre una ventana, escribe, y ve la respuesta llegar poco a poco. Al abrir, el motor es Hermes, el mismo que la web (allí va con la suscripción de OpenAI). Claude Code se elige aparte, en Ajustes.

La instalan sin Terminal: descargan el `.dmg` de Releases, lo arrastran a Aplicaciones y, la primera vez, clic derecho → Abrir. El mismo archivo vale para el chip Apple y para Intel. No está firmado.

## Qué puede hacer

- Dejar Hermes, que es el motor de inicio, o elegir en Ajustes Claude Code o uno de prueba.
- Conectar la ventana al servidor y ver el mismo chat que Ezequiel. Ahí el motor es el del servidor, y Ajustes → Inteligencia funciona como en la web.
- Sin servidor, seguir la misma conversación al cerrar y volver a abrir. Se guarda en el Mac, en la carpeta de datos de la app.
- Parar una respuesta a medias. Si Hermes pide permiso o hace una pregunta, contestar en la tarjeta.
- Ver, en español y con el comando exacto, qué hacer si falta el motor elegido.
- Ver un aviso si en el entorno hay `ANTHROPIC_API_KEY` y se eligió Claude: esa clave se usaría en vez de la suscripción.

## Qué no hace

- No sustituye a la web. WhatsApp, Telegram, widgets y las copias siguen allí.
- No se ha probado con la sesión real de OpenAI ni con la de Claude de Dani. En la máquina donde se escribió el código se prueba el motor de Hermes con un enchufe fingido y el motor de prueba.

## Decisiones

Están en [el diario](../sdd/decisions.md). El contrato de comportamiento (qué se ve, no cómo está programado) está en [la especificación](../sdd/specs/escritorio-electron.md).
