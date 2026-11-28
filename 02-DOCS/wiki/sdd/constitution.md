---
type: constitution
title: HermesBot — Constitution
description: Borrador de las reglas de la casa. Dani todavía no lo ha ratificado.
tags: [sdd, constitution]
timestamp: 2026-11-28T22:20:00Z
topic: sdd
status: draft
version: draft
---

# HermesBot — Constitución

> **Borrador. No está ratificado. No obliga hasta que Dani diga que sí.**
> Una constitución es la lista corta de reglas de la casa: si un cambio las rompe, el cambio está mal aunque arranque.
> Los detalles de cómo está montado el programa viven en la wiki (`02-DOCS/wiki/`), no aquí.

## Hechos que ya dijo Dani

- Quiere la misma conversación que ya usa, en una ventana de su Mac.
- El motor de esa ventana es su suscripción de Claude. Hermes queda como segunda opción.
- Nada de esa ventana se guarda en la nube.
- El código va por ramas y pull request. La rama por defecto no se toca directo.
- Habla en palabras llanas, no en jerga.

## 1. De qué está hecho

1. El chat y la ventana del Mac se escriben en TypeScript, con Node 22. El detalle está en `02-DOCS/wiki/stack/node-y-react.md`.
2. La web que ya usan los socios se queda. La ventana del Mac se añade al lado; no la sustituye.
3. Las dependencias se instalan con npm y el archivo de versiones (`package-lock.json`) se guarda en el repositorio.

## 2. Qué tiene que pasar antes de dar algo por hecho

4. En la carpeta `web`, `npm run typecheck` termina sin errores.
5. En la carpeta `desktop`, `npm test` y `npm run typecheck` terminan sin errores. No hay un porcentaje de cobertura hasta que Dani fije uno.
6. La pantalla habla en español, con frases cortas.

## 3. Cómo se nombra y cómo se escribe un commit

7. La ventana del Mac vive en `desktop/`. La web sigue en `web/`. No se mezcla una dentro de la otra.
8. Los commits no llevan emoji. El aviso está en `.rsc/.no-gitmoji`. Una frase dice qué cambió y por qué.

## 4. Ramas

9. El trabajo va en una rama y entra por pull request. La rama por defecto está cerrada (`.rsc/.no-trunk-open`).
10. **El autor del commit es la persona, no el programa.** No se añade `Co-Authored-By` de una IA ni un pie de «generado con».

## 5. Secretos y la suscripción

11. Ninguna clave se guarda en el repositorio. Si hace falta una, vive fuera, en el Mac de quien la usa.
12. La suscripción de Claude es solo para Dani, en su propio Mac. No se ofrece a otra persona ni se convierte en un servicio.

## 6. La pantalla

13. La ventana del Mac reutiliza el chat que ya existe. Los botones siguen teniendo nombre, para poder usarlos con el teclado. No se abre un proyecto nuevo de accesibilidad en este cambio.

## 7. Qué se apunta

14. Cada decisión que cambie el rumbo se añade a `02-DOCS/wiki/sdd/decisions.md` con la fecha, las opciones y el porqué.

## Listo para fusionar

Un cambio se fusiona solo si se cumple todo esto:

- [ ] `npm run typecheck` en `web` pasa (principio 4).
- [ ] `npm test` y `npm run typecheck` en `desktop` pasan cuando el cambio toca la ventana (principio 5).
- [ ] El texto nuevo de la pantalla está en español (principio 6).
- [ ] El commit no lleva emoji y el autor es la persona (principios 8 y 10).
- [ ] Va en una rama, por pull request (principio 9).
- [ ] No hay claves en el diff (principios 11 y 12).
- [ ] Si la decisión importa, está en el diario (principio 14).

## Preguntas para ratificar

Dani tiene que contestar estas antes de quitar `status: draft`. Hasta entonces estas reglas son una propuesta.

1. ¿La ventana del Mac es solo tuya, o tu socio también la abre en el suyo con su propia suscripción?
2. ¿Basta con que pasen los tests que ya hay, o quieres un mínimo de cobertura (un porcentaje)?
3. ¿La pantalla se queda siempre en español, también los errores?
4. ¿La app del Mac se queda sin firma (clic derecho, Abrir) o más adelante se firma?
5. ¿Hay un límite de velocidad que importe (por ejemplo, la primera palabra de la respuesta en menos de unos segundos)?

## Diario de cambios (solo se añade)

| Fecha | Versión | Cambio | Por qué |
|------|---------|--------|-----|
| 2026-11-28 | draft | `rsc onboard` dejó el esqueleto. | Hacía falta un sitio para las reglas. |
| 2026-11-28 | draft | Se rellenó el borrador con lo que Dani ya había pedido. Sigue sin ratificar. | La fase `constitution` completa el texto; ratificarlo es un sí de Dani. |
