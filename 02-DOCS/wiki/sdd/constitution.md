---
type: constitution
title: OpenBot — Constitución
description: Reglas de la casa para OpenBot, ratificadas por Dani el 2026-11-29.
tags: [sdd, constitution]
timestamp: 2026-11-29T22:12:54Z
topic: sdd
version: v1.0.0
ratified: 2026-11-29
ratified_by: Dani
---

# OpenBot — Constitución

> **Ratificada por Dani el 2026-11-29 (v1.0.0). Obliga.**
> Una constitución es la lista corta de reglas de la casa: si un cambio las rompe, el cambio está mal aunque arranque.
> El detalle de la investigación está en `02-DOCS/wiki/openbot/investigacion-fase0.md`. Aquí solo van las reglas.

## Hechos que ya están pedidos

- La app de verdad es `hermesbot-next/`. La carpeta `web/` es una beta antigua y no se usa de base. Las PR #1 y #2 se hicieron sobre esa carpeta y quedan obsoletas.
- Dani y Ezequiel entran cada uno con su usuario al mismo servidor de Railway. Ven el mismo trabajo. No hay una suscripción por persona.
- El motor principal es Hermes, conectado a la suscripción de OpenAI. Claude Code y otros modelos son opcionales.
- El texto que ve una persona va en español.
- El código entra por una rama y una pull request. La rama por defecto no se toca directo.

## 1. De qué está hecho

1. No se reescribe OpenMausBot. Solo se quita y se añade, con parches pequeños en `hermesbot-next/patches/` y archivos en `hermesbot-next/overlay/`, para poder subir de versión cambiando `OMB_COMMIT` en el Dockerfile.
2. La ventana del Mac y la del iPhone enseñan esa misma app. No se abre un producto nuevo al lado.
3. `web/` no se amplía. Se borrará en otra PR.
3a. La ventana del Mac abre el servidor de Railway. No lleva una copia local de OpenBot ni un segundo motor.
3b. El iPhone usa el icono de la pantalla de inicio (PWA). No hay app nativa ni ficha en la App Store.
3c. Los avisos llegan al icono de OpenBot y también por WhatsApp o Telegram, reutilizando los bots que ya existen (`hermesbot-next/overlay/server/canales/` y `grupos/`). No se crean canales nuevos.

## 2. Quién entra y quién piensa

4. Varias personas, por el servidor de Railway: usuario y contraseña (`OPENBOT_ADMIN_USER` para el primero, invitaciones para los demás). Cada mensaje dice quién lo escribió.
5. Hermes, con la suscripción de OpenAI, es el motor de inicio. Otro modelo solo si se elige a propósito. Nadie paga una suscripción distinta por estar dentro.

## 3. Qué tiene que pasar antes de dar algo por hecho

6. Lo que se toque lleva una prueba, y esa prueba pasa. No hay un porcentaje de cobertura hasta que Dani fije uno.
7. La pantalla nueva habla en español, con frases cortas, también en los errores que ve una persona.

## 4. Cómo se entrega

8. El trabajo va en una rama y entra por pull request. La rama por defecto está cerrada (`.rsc/.no-trunk-open`).
9. Los commits no llevan emoji. El aviso está en `.rsc/.no-emoji`. Una frase dice qué cambió y por qué.
10. **El autor del commit es la persona, no el programa.** No se añade `Co-Authored-By` de una IA ni un pie de «generado con».

## 5. Secretos y Apple

11. Ninguna clave se guarda en el repositorio. Las de Railway y las de la suscripción viven fuera.
12. De momento no se firma ni se notariza con Apple. No se crea una cuenta de pago para publicar. En el Mac se acepta el aviso de «desarrollador no identificado».

## 6. Qué se apunta

13. Cada decisión que cambie el rumbo se añade a `02-DOCS/wiki/sdd/decisions.md` con la fecha, las opciones y el porqué.

## Listo para fusionar

Un cambio se fusiona solo si se cumple todo esto:

- [ ] No reescribe la base: el cambio cabe en un parche pequeño o en `overlay/` (principio 1).
- [ ] No usa `web/` como base (principio 3).
- [ ] El Mac abre el servidor, el iPhone usa el icono y los avisos reutilizan los bots de WhatsApp y Telegram (principios 3a, 3b y 3c).
- [ ] Sigue habiendo un solo servidor para las dos personas, con Hermes y OpenAI como motor de inicio (principios 4 y 5).
- [ ] La prueba de lo que se ha tocado pasa (principio 6).
- [ ] El texto nuevo de la pantalla está en español (principio 7).
- [ ] El commit no lleva emoji y el autor es la persona (principios 9 y 10).
- [ ] Va en una rama, por pull request (principio 8).
- [ ] No hay claves en el diff y no se firma con Apple (principios 11 y 12).
- [ ] Si la decisión importa, está en el diario (principio 13).

## Ratificación

Dani ratificó el 2026-11-29. Estas son sus respuestas:

1. **Resuelta: abre el servidor.** La ventana del Mac abre el OpenBot de Railway. No lleva copia local (principio 3a).
2. **Resuelta: icono de la pantalla de inicio.** iPhone como PWA, sin app nativa (principio 3b).
3. **Resuelta: sin firma.** Se acepta el aviso de «desarrollador no identificado» en el Mac (principio 12).
4. **Resuelta: icono y también WhatsApp o Telegram.** Cambia la recomendación de la fase 0, que era solo el icono (principio 3c).
5. **Resuelta: sí.** Las reglas de la casa son las de este documento: no reescribir la base (`OMB_COMMIT=83d18e3`), parches pequeños, español, un servidor para Dani y Ezequiel, Hermes con OpenAI, sin firma y prueba obligatoria.

## Diario de cambios (solo se añade)

| Fecha | Versión | Cambio | Por qué |
|------|---------|--------|-----|
| 2026-11-29 | draft | `rsc onboard` 4.2.1 dejó el esqueleto. | Hacía falta un sitio para las reglas. |
| 2026-11-29 | draft | Se rellenó con las reglas pedidas para OpenBot. Sigue sin ratificar. | La fase 0 cierra el borrador. Ratificarlo es un sí de Dani. |
| 2026-11-29 | v1.0.0 | Ratificada por Dani. Se quita `status: draft` y se añaden los principios 3a, 3b y 3c con sus respuestas. | Dani contestó las cinco preguntas abiertas. |
