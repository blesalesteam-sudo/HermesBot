---
type: verification
title: Verificación — openbot-escritorio-mac (Linux) — 2026-11-29
description: Evidencia en Linux de la app de Mac de OpenBot: tests node:test, parches sobre el commit fijado, construcción de Electron sin empaquetar y arranque bajo xvfb. El .dmg no se puede generar aquí.
tags: [sdd, verification]
timestamp: 2026-11-29T23:59:00Z
topic: sdd
slug: openbot-escritorio-mac
source_state: 1ec824c + los cambios de su commit «Fase 1 (Mac): tests y verificación en Linux»
---

# Verificación — openbot-escritorio-mac (Linux) — 2026-11-29

Máquina: Linux 6.12, Node v24.22.1, Electron 43.5.0, electron-builder 26.15.3, commit fijado de OpenMausBot `83d18e3af95960a9791aacd662c0d6e38a929934`.
**Todo lo de abajo es de Linux. Esta máquina no es un Mac: el `.dmg` no se puede generar aquí** (necesita `hdiutil` y las herramientas de macOS) y no se ha generado. Los criterios `[Mac]` quedan sin verificar.

## Stack gate

- `node --test "openbot-mac/test/*.test.mjs"` → **PASS: 71 pruebas, 71 pasan, 0 fallan, 0 saltadas** (31 s; con `actionlint` 1.7.7 en el `PATH`). Salida completa al final.
- Sin `actionlint` instalado: 70 pasan y 1 saltada (la de `actionlint`). Con `OPENBOT_SALTAR_HUMO=1`: 66 pruebas, 64 pasan, 2 saltadas (humo y `actionlint`), 2,5 s.
- `npm test` (desde `openbot-mac/`) → 71 pruebas, 70 pasan, 1 saltada (`actionlint`, que no estaba en el `PATH` de esa ejecución).
- `node --check` sobre todos los `.mjs` y `.cjs` de `scripts/`, `test/`, `overlay/` → sin errores. No hay TypeScript en `openbot-mac/`, así que no hay typecheck que correr.
- `node openbot-mac/scripts/construir.mjs --version 0.0.1 --solo-dir` (Electron para Linux x64, sin empaquetar, `--dir`) → código 0. Resultado: `release/linux-unpacked/` (331 MB), `resources/app.asar` con `package.json` `productName: OpenBot` y `version: 0.0.1`, `resources/licenses/` con LICENSE y NOTICE de la base (Apache-2.0). **No hay `app-update.yml` ni `latest*.yml`.**
- Arranque del binario construido bajo `xvfb-run` con una dirección guardada y un servidor falso: el servidor recibe `GET /.well-known/openmausbot/environment` y `GET /` a los 1,2 s; `~/.openmausbot` no se crea.
- `actionlint` 1.7.7 sobre `.github/workflows/release-mac.yml` → sin avisos (código 0).
- `npm audit --omit=dev` → 0 vulnerabilidades (no hay dependencias de producción). `npm audit` completo → 7 (6 moderadas, 1 alta) en el árbol de `electron-builder` (herramienta de construcción, no se empaqueta). No se han tocado.

## Task done-checks

No hay plan de tareas (`plans/`) ni `progress/` para esta spec: es un hueco de trazabilidad, anotado. Lo pedido en este paso:

- [x] Batería `node:test` de la spec: `fetch`, `patches`, `patched-tree`, `start-url`, `icon`, `workflow`, `base-tests`, `smoke` (más `alcance`, que ya existía) — 71 pruebas, ver arriba.
- [x] Prueba de humo con xvfb contra un servidor falso, saltable con `OPENBOT_SALTAR_HUMO=1` (documentado en la spec, «Tests»).
- [x] Spec corregida: `node --test openbot-mac/test/` falla en Node 24 (`Cannot find module '.../openbot-mac/test'`, comprobado); ahora dice `node --test "openbot-mac/test/*.test.mjs"`. Una prueba (`workflow.test.mjs`) vigila que no vuelva.
- [x] Construcción de Electron para Linux sin empaquetar y arranque bajo xvfb, hechos de verdad.

## Criterios de aceptación

| # | Tipo | Estado | Evidencia |
|---|---|---|---|
| 1 | Linux | **Verificado** | `node openbot-mac/scripts/descargar.mjs` → `HEAD: 83d18e3af95960a9791aacd662c0d6e38a929934`, igual que `ARG OMB_COMMIT` del Dockerfile. `fetch.test.mjs`: «la descarga real de OpenMausBot queda en el OMB_COMMIT» y las de commit inexistente y carpeta no vacía. |
| 2 | Linux | **Verificado** | `patches.test.mjs`: los cuatro en orden con `patch -p1 --batch --fuzz=0`, código 0, sin `.rej`/`.orig`, sin «offset»; aplicarlos dos veces falla; un parche con contexto cambiado se rechaza. |
| 3 | Linux | **Verificado** | `patched-tree.test.mjs`: `appId: com.openbot.mac`, `productName: OpenBot`, `publish: null` (sin proveedor), sin `protocols`, sin `afterPack`, sin `milind-soni` ni `openmausbot://` en `electron-builder.yml` y `package.json`, `mac.target` único `dmg` universal, sin `extraResources` de CUA, navegador, DuckDB, cloudflared ni dictado. |
| 4 | Linux | **Verificado, con un límite** | `patched-tree.test.mjs`: cero llamadas a `startUpdater(` y a `registerUpdaterIpc(` en `main.mjs`; `launchAnalyticsAllowed` devuelve `false` en todas las combinaciones (se importa el módulo y se ejecuta). La construcción `--dir` no genera `app-update.yml`. El binario construido arranca. **Límite:** no se ha espiado la red del proceso para ver que no sale ninguna petición a GitHub; es la ausencia de llamada en el código, no una captura de tráfico. |
| 14 | Linux | **Verificado** | `workflow.test.mjs`: solo `workflow_dispatch`, entrada `version` obligatoria y única, la expresión `X.Y.Z` del propio workflow rechaza `1.0`, `v1.0.0`, `1.0.0-rc1`, `1.0.0; rm -rf /`…; permisos `contents: read` y `contents: write` solo en el trabajo que publica; `macos-15`; repo `blesalesteam-sudo/HermesBot`; bloque de firma y notarización comentado, sin valores y sin ningún `secrets.` activo; ficha en español. `actionlint` 1.7.7 sin avisos. |
| 16 | Linux | **Verificado** | 71/71 con el comando de la spec corregido; salida al final de este archivo. |
| 17 | Linux | **Verificado solo en lo comprobable** | `git diff claude/project-thread-wtyy88...HEAD -- hermesbot-next web` → vacío: la rama no toca `hermesbot-next/`, `web/` ni (por tanto) `hermesbot-next/railway.json`. **No se ha usado la web de Railway** para entrar y hablar con el bot: eso se deduce de que no hay cambios, no se ha ejecutado. |
| 5–13, 15, 18 | Mac | **No verificado** | Necesitan el `.dmg` real en un Mac (o el runner `macos-15`). Lo que sí se ve en Linux de su contenido, y no los da por verificados: pantalla de inicio y dirección guardada (`smoke`), enlace externo a `shell.openExternal` (`smoke`), aviso en español con «Reintentar» (`smoke` + `start-url`), nombre e icono (`icon`, `patched-tree`). |

## Prueba de humo (qué se vio y qué no)

Electron de la base con los parches, bajo `xvfb-run`, `HOME` y datos en carpetas temporales, servidor falso en `127.0.0.1`:

- Sin dirección guardada: carga `electron/openbot-inicio.html`, título «OpenBot», una sola ventana, ningún socket TCP en escucha en los procesos de Electron, no existe `~/.openmausbot`, no se guarda ninguna dirección.
- Con dirección guardada: carga `http://127.0.0.1:<puerto>/` con título «OpenBot», sin pasar por la pantalla de inicio; un `window.open("https://enlace-externo.invalid/ruta?x=1")` llama a `shell.openExternal` con esa URL y no abre ventana.
- Cookie `Max-Age` del servidor: al cerrar con gracia y reabrir con la misma carpeta de datos, el servidor recibe `Cookie: sesion=abc123`; con otra carpeta de datos, no.
- Dirección guardada caída: vuelve a la pantalla de inicio y no borra la dirección.
- Control negativo: arrancando a propósito con `--remote-debugging-port=0`, la prueba de «ningún puerto» **falla** (detecta el socket).
- **Qué no ve:** el hook sustituye `shell.openExternal`, así que no comprueba que macOS abra el navegador; `--no-sandbox` solo en las pruebas; no se mira el título de la ventana nativa del Dock/menú (eso es del Mac); una caída del servidor se simula con el puerto cerrado, no con Wi-Fi apagado.

## Controles de las pruebas propias

Las pruebas de `workflow.test.mjs` se probaron en ambos sentidos: con el workflow real pasan; con `push:` añadido, con un valor puesto en `CSC_LINK` del bloque comentado y con `macos-14`, la prueba correspondiente falla. Se restauró el archivo (`git status` limpio en `.github/`). Lo que no compra: reconocen esos cambios concretos, no cualquier violación de las reglas.

## Rollback

`git revert <sha del commit «Fase 1 (Mac): tests y verificación en Linux»>`. Solo añade archivos de prueba, una sección de spec y este registro; no toca código de producto, `hermesbot-next/` ni Railway. No hay migraciones ni banderas.

## Capas no ejecutadas

- **HERRAMIENTA-AUSENTE** — construcción del `.dmg` (`hdiutil`) y mezcla universal arm64+x64: la superficie existe, la herramienta no está en Linux; no corrió nada en su lugar. Tampoco se probó `--dir` para arm64.
- **SUSTITUIDA** — arranque del `.dmg` en macOS: se ejecutó la construcción `--dir` de Linux x64 y la prueba de humo bajo xvfb. No puede detectar nada de macOS: firma ad hoc, Gatekeeper, TCC, Dock, menú nativo, `.icns`.
- **NO-APLICA** — typecheck/lint: no hay TypeScript ni linter configurado en `openbot-mac/` (`node --check` sí corrió).
- **SUSTITUIDA** — cobertura: no se mide. Es un conjunto de pruebas de comportamiento sobre un árbol descargado, no de líneas del propio repo (unas 530 líneas de scripts y overlay); no puede detectar código sin ejercitar.
- **HERRAMIENTA-AUSENTE en el CI** — `smoke.test.mjs` se salta sola en `ubuntu-24.04` mientras el workflow no instale `xvfb` (`sudo apt-get install -y xvfb`); no se ha tocado el workflow en este paso.
- **No ejecutado** — el workflow en GitHub (solo se prueba su forma).

## Hallazgos descartados y observaciones

- «`publish: null` podría seguir generando `app-update.yml`» — descartado: la construcción `--dir` no lo genera (`find release -name app-update.yml` vacío).
- «El árbol empaquetado arrastra los `*.node-test.mjs` de la base» — cierto (el `files:` de la base solo excluye `*.test.*`); `app.asar` queda con 576 entradas. No es un fallo de la spec; se anota por si se quiere recortar el tamaño en una fase posterior.
- «Los parches borran los iconos de la base» — comprobado en `icon.test.mjs`: ni `icon.icns` ni `icon-1024.png` quedan, y el PNG nuevo coincide byte a byte con el generado ahora desde `gen-openbot-logo.mjs`.

## Veredicto: PASS en lo que se puede verificar en Linux (criterios 1, 2, 3, 4, 14, 16; el 17 solo en su parte comprobable). Los criterios [Mac] 5–13, 15 y 18 siguen sin verificar.

## Salida de las pruebas (`node --test "openbot-mac/test/*.test.mjs"`)

```text
✔ no sale la barra lateral de lugares (ni «Este Mac» ni otros servidores)
✔ no se registra el atajo global de dictado
✔ el menú no ofrece abrir al iniciar sesión
✔ el menú solo añade «Cambiar servidor…»
✔ server-probe.node-test.mjs de la base pasa en el árbol parcheado
✔ server-address.node-test.mjs de la base pasa en el árbol parcheado
✔ saved-server.node-test.mjs de la base pasa en el árbol parcheado
✔ desktop-notifications.node-test.mjs de la base pasa en el árbol parcheado
✔ main-navigation.node-test.mjs de la base pasa en el árbol parcheado
✔ el script lee el commit del Dockerfile del servidor (una sola fuente)
✔ el script no repite el commit: no hay 40 hex escritos en scripts ni en el workflow
✔ descargar un commit de un repositorio local deja el HEAD en ese commit
✔ un commit que no existe en el repositorio hace fallar la descarga
✔ no descarga encima de una carpeta con cosas
✔ la descarga real de OpenMausBot queda en el OMB_COMMIT del Dockerfile
✔ el commit sale del Dockerfile del servidor, una sola fuente
✔ sin ARG OMB_COMMIT falla en vez de adivinar
✔ build/icon.png es un PNG de 1024×1024
✔ el icono de la ventana (app-icon.png) es un PNG de 512×512
✔ es el logo de OpenBot generado ahora mismo, no un archivo copiado
✔ no es el de la base: ni sus iconos están en el árbol ni los bytes coinciden
✔ identidad: appId com.openbot.mac y productName OpenBot
✔ sin publish ni protocols: ni autoactualizador ni esquema openmausbot://
✔ no aparece milind-soni ni openmausbot:// en electron-builder.yml ni en package.json
✔ la marca de la base no es la de este producto (nombre, descripción, desktopName)
✔ mac.target es solo dmg universal, sin firma de pago ni notarización
✔ no hay extraResources de control del ordenador, navegador, DuckDB, cloudflared ni dictado
✔ el micrófono es el único permiso declarado, en español
✔ startUpdater no se ejecuta y no se registra su IPC
✔ sin analítica: launchAnalyticsAllowed es siempre falso
✔ sin autoactualizador: no hay app-update.yml en el árbol ni opciones que lo generen
✔ el parche 03 cambia como mucho 150 líneas de electron/main.mjs (los cuatro juntos)
✔ la carcasa conserva LICENSE y NOTICE de la base (Apache-2.0)
✔ el overlay llega al árbol: pantalla de inicio, preload e icono
✔ el arranque empaquetado usa el menú «Cambiar servidor…» y no arranca el servidor local
✔ hay exactamente los cuatro parches de la spec, en orden
✔ `patch` está instalado
✔ los cuatro aplican en orden, con código 0, sin .rej ni .orig
✔ cada parche aplica solo con --fuzz=0 y sin desfase («offset»)
✔ aplicarlos dos veces falla (no son idempotentes a propósito)
✔ un parche con contexto cambiado se rechaza (el commit fijado manda)
✔ la pantalla de inicio ofrece «Reintentar» y «Cambiar servidor…» en español
  ✔ sin dirección guardada abre la pantalla de inicio, titulada OpenBot, sin servidor ni puertos ni ~/.openmausbot
  ✔ con dirección guardada abre la URL de prueba (título OpenBot) y desvía el enlace externo al navegador
  ✔ la cookie con Max-Age sigue ahí tras cerrar y volver a abrir con la misma carpeta de datos
  ✔ con otra carpeta de datos no hay sesión (la cookie es de la carpeta, no global)
  ✔ con la dirección guardada caída vuelve a la pantalla de inicio (el aviso con «Reintentar») y no borra la dirección
✔ humo con xvfb contra un servidor falso
✔ https válido con descriptor: se acepta y se guarda en la carpeta de datos
✔ sin esquema, con espacios y barra final: guarda solo el origen https
✔ http:// público: se rechaza sin llamar a la red y sin guardar
✔ http:// en localhost (pruebas) y red privada sí se admite
✔ respuesta sin environmentId: «no es un OpenBot» y no se guarda
✔ servidor caído: «no llega» y no se guarda
✔ texto vacío, código o basura: mensaje en español y nada guardado
✔ hay frase en español para cada problema que puede devolver la base, y ninguna en inglés
✔ leerDireccion solo se fía de un origen http(s) bien formado
✔ una dirección buena no pisa la anterior si la siguiente es mala
✔ el código de la base se reutiliza, no se copia: openbot-inicio importa server-probe
✔ solo se dispara con workflow_dispatch: ni push, ni pull_request, ni schedule
✔ la entrada `version` es obligatoria
✔ la versión solo acepta X.Y.Z (se ejecuta la misma expresión del workflow)
✔ permisos: contents: read por defecto y contents: write solo en el trabajo que publica; nada más
✔ runners: pruebas en ubuntu-24.04, construcción en macos-15 y después de las pruebas
✔ publica en GitHub Releases de blesalesteam-sudo/HermesBot con el tag openbot-mac-v<versión>, y falla si ya existe
✔ no hay tags ni pushes desde el workflow, ni acciones de terceros fuera de actions/*
✔ el bloque de firma y notarización está comentado, completo y sin valores
✔ la ficha del release dice en español cómo abrir una app sin firma en macOS
✔ construye con la versión de la entrada y firma ad hoc, universal primero y plan B por arquitectura
✔ pasa actionlint si está instalado (en la máquina o en el CI)
✔ la spec no manda ejecutar `node --test openbot-mac/test/` (en Node 24 hay que usar el patrón de archivos)
ℹ tests 71
ℹ suites 0
ℹ pass 71
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 31204.983211
```
