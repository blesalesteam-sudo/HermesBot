---
type: verification
title: Verificación — openbot-escritorio-mac (URL por defecto, carga y release por tag) — 2026-11-30
description: Evidencia en Linux de la segunda ronda de la app de Mac de OpenBot: abre el OpenBot de Railway por defecto, pantalla de carga y de error, y release por push de tag. El .dmg sigue sin poder generarse aquí.
tags: [sdd, verification]
timestamp: 2026-11-30T12:00:00Z
topic: sdd
slug: openbot-escritorio-mac
source_state: 126f725 + los cambios del commit «Fase 1 (Mac): abre OpenBot de Railway por defecto, pantalla de carga y release por tag»
---

# Verificación — openbot-escritorio-mac, segunda ronda — 2026-11-30

Máquina: Linux 6.12, Node 24, Electron del `package-lock.json`, commit fijado de OpenMausBot `83d18e3af95960a9791aacd662c0d6e38a929934`. Sigue sin ser un Mac: **no se ha generado ningún `.dmg`** y los criterios `[Mac]` quedan sin verificar. La primera ronda está en `openbot-escritorio-mac-2026-11-29.md`.

## Qué cambió

1. URL por defecto `https://hermesbot-next-production.up.railway.app`, en `openbot-mac/overlay/electron/openbot-config.mjs`. Si hay una guardada, manda la guardada. El arranque ya no abre la pantalla de la dirección; solo `OpenBot > Cambiar servidor…` o el aviso de error.
2. Pantalla de carga local (`openbot-cargando.html`): logo, nombre «OpenBot», indicador y «Cargando OpenBot…», con el fondo de la web. Aviso «No se puede conectar con OpenBot…» con «Reintentar» y «Cambiar servidor…» (fallo de carga, 5xx o 25 s sin respuesta).
3. `release-mac.yml`: nuevo disparador `push` de tags `openbot-mac-v*`, versión sacada del tag (o de la entrada a mano), un tag ya existente no hace fallar el disparo por tag, `.dmg` también como artifact del run, `contents: write` solo en el trabajo que publica, firma y notarización siguen comentadas.
4. Parche `03` rehecho (sigue habiendo cuatro parches, aplican limpios con `--fuzz=0` y sin desfase sobre el commit fijado): `abrir` ya no navega, solo deja la ventana creada; la carga la hace el overlay; el `did-fail-load` de la base cede ante el aviso.
5. `README-MAC.md` y la spec puestos al día.

## Stack gate

- `node --test "openbot-mac/test/*.test.mjs"` → **PASS: 90 pruebas, 89 pasan, 0 fallan, 1 saltada** (`actionlint` no está instalado), 34 s. La de humo con `xvfb` se ejecutó (no se saltó).
- `npx -y @ericrisco/rsc@4.2.1 spec gate` → **5/5 pass**; `openbot-escritorio-mac.md`: 8 puntos abiertos, 8 tipados.
- `npx -y @ericrisco/rsc@4.2.1 doctor` → `healthy: true`, sin comandos huérfanos ni pendientes.
- Los parches: `patches.test.mjs` (cuatro parches, `--fuzz=0`, sin `.rej`/`.orig`/desfase) y `alcance.test.mjs`, en verde.

## Criterios de aceptación

| # | Tipo | Estado | Evidencia |
|---|---|---|---|
| 2 | Linux | Verificado | `patches.test.mjs` con el parche `03` nuevo |
| 6 | Mac | **No verificado** | en Linux, lo equivalente: criterio 19 |
| 10 | Mac | **No verificado** | en Linux, lo equivalente: criterio 20 |
| 12 | Mac | **No verificado** | el menú sigue en el parche (`alcance.test.mjs`); falta verlo en un Mac |
| 14 | Linux | Verificado la forma | `workflow.test.mjs`: disparadores, versión del tag y de la entrada (se ejecuta el shell con tags buenos y malos), tag ya existente, artifact, permisos, firma comentada. No se ejecutó en GitHub |
| 15 | Mac | **No verificado** | hay que empujar el tag |
| 16 | Linux | Verificado | 89 pasan, 1 saltada |
| 19 | Linux | Verificado | `carga.test.mjs` (constante, guardada gana, guardada rota se ignora) y `smoke.test.mjs` (abre la de por defecto sin preguntar y la guardada manda) |
| 20 | Linux | Verificado | `smoke.test.mjs` bajo `xvfb` |
| 21 | Mac | **No verificado** | el flash en blanco solo se ve en un Mac con GPU |

## Prueba de humo (qué se vio y qué no)

Se vio, con Electron bajo `xvfb` contra un servidor falso:

- Sin dirección guardada y con la de por defecto apuntando a un servidor falso que tarda 1,8 s: primero carga `openbot-cargando.html` (ventana titulada «OpenBot», fondo de la ventana `#FCFCFC`, una captura con más del 0,5 % de píxeles distintos del fondo: logo, nombre e indicador dibujados) y después la web. Una sola ventana, sin puertos, sin `~/.openmausbot`, sin guardar la de por defecto.
- Con servidor caído: aviso con «No se puede conectar con OpenBot», «Reintentar» y «Cambiar servidor…». Pulsar «Reintentar» vuelve a la pantalla de carga y, como sigue caído, al aviso. Pulsar «Cambiar servidor…» abre la ventana «Cambiar servidor». La dirección guardada se conserva.
- Con una guardada caída y otra de por defecto viva: se intenta la guardada y no se pide nada a la de por defecto.
- Se mantienen la cookie persistente, el enlace externo desviado y el aislamiento por carpeta de datos de la primera ronda.

No se vio:

- La web real de Railway. El 2026-11-30 Dani comprobó que `GET /.well-known/openmausbot/environment` responde 200 con `label` «OpenBot» y `version` `0.1.181`; esta máquina no llamó a esa dirección (las pruebas usan un servidor falso con `OPENBOT_URL_POR_DEFECTO`, que existe solo para ellas).
- El aspecto en un Mac, con tema claro y oscuro reales. El fondo oscuro `#121212` se comprueba por texto, no por pantalla.
- Un 5xx real de Railway (servicio dormido): está en el código, no tiene prueba de humo propia.

## Controles de las pruebas propias

- La captura de la pantalla de carga se probó primero leyendo el texto de la página, y fallaba: Electron ejecutaba el JavaScript ya en la página nueva. Por eso la prueba usa una captura de píxeles, que es del momento.
- Las pruebas del workflow ejecutan el shell real del paso de la versión con tags malos (`openbot-mac-v1.2`, `-rc1`, `vx.y.z`, vacío, otro prefijo) y exigen código distinto de 0 y nada escrito en la salida.

## Rollback

Un solo commit: `git revert <hash>` devuelve la pantalla de dirección en el arranque, el parche `03` anterior y el workflow solo manual. No hay tag, release ni artifact creados por esta ronda.

## Capas no ejecutadas

- Ejecutar el workflow en GitHub con un tag (no se empuja ningún tag desde aquí).
- `actionlint` (no instalado en esta máquina; el workflow cambió y conviene pasarlo).
- Todo lo `[Mac]`.

## Veredicto: PASS en lo verificable en Linux (criterios 2, 14 en su forma, 16, 19 y 20). Siguen sin verificar los `[Mac]` 5–13, 15, 18 y 21.
