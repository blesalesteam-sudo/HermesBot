---
type: verification
title: Verificación — openbot-escritorio-mac (ventana en blanco entre la pantalla de carga y la web, parche 06) — 2026-11-30
description: Causa raíz del blanco que sigue viendo Dani con la 0.1.1, el parche 06 que lo arregla y la evidencia en Linux, con el app.asar real del .dmg y el servidor real.
tags: [sdd, verification, debug]
timestamp: 2026-11-30T21:00:00Z
topic: sdd
slug: openbot-escritorio-mac
source_state: bd4fca1 + los cambios del commit «Fase 1 (Mac): la pantalla de carga se queda hasta que la web pinta (parche 06)»
---

# Verificación — openbot-escritorio-mac, blanco tras la pantalla de carga (parche 06) — 2026-11-30

Máquina: Linux 6.12, Node 24, Electron 43.5.0, commit fijado `83d18e3af95960a9791aacd662c0d6e38a929934`. Sigue sin ser un Mac: **no se ha generado ningún `.dmg`** y lo de macOS (GPU, red doméstica, llavero) queda sin verificar.

## Lo que pasó (0.1.1, Dani en su Mac)

La pantalla de carga sale, pero poco rato; después la ventana queda en blanco hasta que aparece la web, mucho más tiempo que en Linux.

## Causa raíz (reproducida con el `app.asar` real de 0.1.1, `isPackaged = true`, `xvfb`, servidor real; registros del orquestador `repro/run1.log`, `run3-frio.log`, `run3-caliente.log`, `run4.log`)

1. **La pantalla de carga y la web comparten el mismo `webContents`.** `openbot-inicio.mjs`, `navegar()` (línea 128 de la versión de `bd4fca1`): `win.loadFile(CARGANDO)` (134) y, al terminar, `win.loadURL(origin)` (137) en el mismo `webContents`. Al llegar la cabecera del HTML remoto (`did-navigate`, línea 111; a los ~0,9–1,7 s) Chromium descarta la página `file://` (navegación entre orígenes distintos: no hay «paint holding») y deja el documento de la web. El `index.html` de la web es solo `<div id="root"></div>`, sin fondo ni splash: **blanco hasta que la web pinta**. La pantalla de carga se veía solo ~0,5–0,9 s (captura `/tmp/capt1/w1-000818.png` «Cargando OpenBot…», luego `w1-003013.png` en blanco, `w1-003788.png` el login).
2. **Cuánto dura el blanco.** Desde el `commit`: ~1,8–2,1 s en frío (caché vacía) y ~1,1 s en caliente en el box; en el Mac de Dani, más (red doméstica y servidor lento). Cascada medida con CDP en frío: HTML (TTFB 335 ms) → 3 CSS bloqueantes sin caché (`openbot-theme.css`, `openbot-movil.css`, `openbot-escritorio.css`, 0,3–0,6 s cada vez, también en caliente) + `index.js` → chunks `styles-*.js` 1,2 MB, `App-*.js` 2,7 MB, `PlacesRail-*.js` 572 KB, `styles-*.css` 386 KB, todo sin comprimir → `/api/brand` y `/api/auth/session` (~0,38 s) → `/.well-known/openmausbot/environment` → `/api/window-prefs` → pinta.
3. **La caché se borraba al actualizar.** `evictStartupCacheOnce` (`main.mjs` línea 2796 del asar; `startup-cache-eviction.mjs` líneas 44-56) llama a `session.defaultSession.clearCache()` en cada cambio de versión: tras actualizar, la primera apertura baja de nuevo ~4,9 MB sin comprimir. La ventana solo muestra la web remota, con archivos con hash e `immutable`: no aporta nada.
4. **`activeId: "local"` no causa espera al arrancar** (`abrir()` lo vuelve a poner en el remoto; `run4.log`). Lo pone en local alguna acción de la base (`main.mjs` del asar 869, 1472, 1760, 1779: abrir ajustes de la nube/workspaces). Esas rutas están protegidas por `serverReady` (siempre falso aquí) salvo `openWorkspaceSettings` (1781), que pasa por `navigateMainWindow`. Aun así `activeOrigin()` (1501) devolvía `rendererOrigin()` (servidor local que no existe) con `activeId` en `local`.
5. **«two places: this computer did not say which bots it has (not running)» a los ~60 s** es `two-places.mjs:195` (`refresh`), de `installTwoPlacesMain` (`main.mjs:2584`): un refresco de fondo que pregunta al servidor local (que no corre) y lee el remoto cada 10 min. No bloquea, pero sobra.
6. **No eran la causa:** el service worker de la web (`/openbot-sw.js`) no tiene manejador `fetch`; los `setInterval` de la web son los mismos que en el navegador.

## Arreglo: parche `06-pantalla-de-carga-hasta-pintar` (18 líneas cambiadas en `main.mjs`; entre todos los parches, 91 de las 150 permitidas) y `overlay/electron/openbot-inicio.mjs`

- **Técnica elegida: capa encima.** `cubrir()` crea un `WebContentsView` con `openbot-cargando.html`, del tamaño del contenido de la ventana (se reajusta en `resize`, `enter-full-screen` y `leave-full-screen`), con el fondo de la web (`windowBackground(...)`: `#fcfcfc` claro, `#121212` oscuro), por encima de la ventana principal, que carga la web remota por debajo y ya no pasa por `loadFile`. Se quita (`quitarCapa()`) cuando `sondear()` ve contenido visible: cada 150 ms ejecuta en la web `PINTADA` (texto en `body`, o `img`/`svg`/`input`/`canvas`/`video` dentro de `#root`, y luego dos `requestAnimationFrame`, con tope de 300 ms por si la ventana no pinta). El tope `ESPERA_MS` (25 s) sigue dando el aviso de error con «Reintentar» y «Cambiar servidor…»; un 5xx o un fallo de carga lo dan al instante. El aviso se pone en la misma capa (cambio de `#hash`, que `openbot-cargando.html` pinta también con `hashchange`).
- **Por qué no una ventana oculta que se muestra en `ready-to-show`:** `ready-to-show` salta con el primer pintado del documento remoto, que sigue siendo el `<div id="root">` vacío; el blanco seguiría ahí. La capa se mantiene hasta que hay contenido real.
- **Por qué no meter un splash en el HTML de la web:** `web/` y `hermesbot-next/` no se tocan en esta ronda, y vale para cualquier servidor al que apunte «Cambiar servidor…».
- **Caché:** `evictStartupCacheOnce` ya no se llama (el import queda, sin uso, para no tocar más líneas).
- **`two-places`:** `account: () => null` en la llamada a `installTwoPlacesMain`: `refresh()` sale antes de preguntar a nadie.
- **Servidor local:** `activeOrigin()` devuelve `activeRemote(...)?.origin ?? openBotInicio.origen()`; `navigateMainWindow()` manda a `openBotInicio.abrirWeb()` cualquier navegación al origen local; `createWindow()` abre la web con `openBotInicio.abrirWeb(...)` (con la capa encima también al reabrir la ventana, no solo en el arranque).
- Se mantiene: URL por defecto, la guardada gana, `Cambiar servidor…`, enlaces externos al navegador, sin actualizador ni analítica, sin `safeStorage` propio.

## Evidencia (xvfb, `isPackaged` simulado; fotogramas = captura de la PANTALLA cada ~100 ms con `desktopCapturer`, píxeles de la ventana distintos de su esquina; «en blanco» = 50 o menos)

| Caso | Antes (`bd4fca1`) | Después |
|---|---|---|
| Servidor real de Railway, caché vacía, 3 pasadas | 3, 3 y 3 fotogramas en blanco (de ~105), todos seguidos | **0, 0 y 0** (de ~105); capa quitada a los ~4,0–4,3 s, web cargada a ~2,7–2,9 s |
| Servidor falso: HTML con `<div id="root">` vacío y JS que tarda 3 s (`smoke.test.mjs`) | blanco hasta que llega el JS | 37 fotogramas, 0 en blanco; la capa se quita 3,5 s después del HTML |
| 503 (`smoke.test.mjs`) | aviso en la ventana | la capa pasa a «No se puede conectar con OpenBot» y se queda; se ve en pantalla |
| Servidor caído + «Reintentar» + «Cambiar servidor…» | igual | igual (la prueba existente, adaptada a la capa) |

El blanco medido en el box es corto (~0,3 s) porque la red es rápida; en el Mac de Dani, con la cascada de arriba, dura lo que tarde la web. La capa cubre todo ese tiempo.

## Pruebas nuevas o cambiadas

- `smoke.test.mjs`: «la pantalla de carga se queda hasta que la web pinta…» (captura de pantalla cada ~100 ms, ningún fotograma en blanco, capa quitada entre 2 y 6 s tras el HTML) y «503 → aviso y se queda». Adaptadas la de enlace externo (orden de las cargas) y la de «Reintentar».
- `carga.test.mjs`: forma de la capa, la expresión `PINTADA` evaluada con documentos falsos, caché no borrada, `two-places` sin cuenta, `activeOrigin()` y `navigateMainWindow` sin servidor local.
- `patches.test.mjs`: los seis parches aplican limpios (`--fuzz=0`) sobre `OMB_COMMIT`; `patched-tree.test.mjs`: tope de 150 líneas con los seis.
- `fixtures/hook-humo.cjs`: ve también la capa (`web-contents-created`), captura de pantalla opcional (`OPENBOT_HUMO_FOTOGRAMAS=1`).

## Suite

`node --test "openbot-mac/test/*.test.mjs"`: **102 pruebas, 102 pasan, 0 saltadas** en 58 s. `spec gate` 5/5 y `doctor` sano.

## Lo que no se ha verificado

- En un Mac real: GPU, el ancho de banda de Dani, el comportamiento del `WebContentsView` con pantalla completa y varios monitores. Queda el criterio 30 de la spec. Este parche no sale solo: va en la 0.1.2 junto con el 07 (reabrir desde el Dock).
- Que la capa tape un `window.open` hijo o paneles de la base (no se usan en OpenBot).
- La lentitud en sí de la web (assets sin comprimir, 3 CSS bloqueantes sin caché): es de `hermesbot-next`, que esta ronda no toca. Se anota para la fase de mejora.
