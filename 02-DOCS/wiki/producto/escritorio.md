---
type: article
title: La ventana del Mac
description: Qué hace la app de escritorio y qué se decidió.
tags: [producto, escritorio]
timestamp: 2026-11-28T22:20:00Z
topic: producto
---

# La ventana del Mac

Dani abre una ventana, escribe, y ve la respuesta llegar poco a poco. No hace falta pegar una clave de pago por uso si ya ha entrado en Claude con `claude`.

## Qué puede hacer

- Elegir el motor en Ajustes: Claude (el de siempre), Hermes (el de la web) o uno de prueba.
- Seguir la misma conversación al cerrar y volver a abrir. Se guarda en el Mac, en la carpeta de datos de la app.
- Parar una respuesta a medias.
- Ver, en español y con el comando exacto, qué hacer si falta Claude o si no hay sesión.
- Ver un aviso si en el entorno hay `ANTHROPIC_API_KEY`: esa clave se usaría en vez de la suscripción.

## Qué no hace

- No sustituye a la web. WhatsApp, Telegram, widgets y las copias siguen allí.
- No se ha probado con la sesión real de Claude de Dani. En la máquina donde se escribió el código solo corre el motor de prueba.

## Decisiones

Están en [el diario](../sdd/decisions.md). El contrato de comportamiento (qué se ve, no cómo está programado) está en [la especificación](../sdd/specs/escritorio-electron.md).
