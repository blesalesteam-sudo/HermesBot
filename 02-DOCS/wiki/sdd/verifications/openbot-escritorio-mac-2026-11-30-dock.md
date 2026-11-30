---
type: verification
title: Verificación — openbot-escritorio-mac (reabrir la ventana desde el Dock tras cerrarla, parche 07) — 2026-11-30
description: Causa, el parche 07 y la evidencia en Linux (macOS simulado de forma acotada) de que cerrar la ventana y abrir la app otra vez vuelve a sacar la ventana con la capa de carga y la web.
tags: [sdd, verification, debug]
timestamp: 2026-11-30T23:00:00Z
topic: sdd
slug: openbot-escritorio-mac
source_state: 99d8cca + los cambios del commit «Fase 1 (Mac): reabrir la ventana desde el Dock tras cerrarla (parche 07)»
---

# Verificación — openbot-escritorio-mac, reabrir desde el Dock (parche 07) — 2026-11-30

Máquina: Linux 6.12, Node 24, Electron 43.5.0, commit fijado `83d18e3af95960a9791aacd662c0d6e38a929934`, `xvfb`. Sigue sin ser un Mac: **no se ha generado ningún `.dmg`** y el comportamiento real del Dock queda sin verificar.

## Lo que pasó (0.1.1, Dani en su Mac)

La primera vez la app abre. Si cierra la ventana (botón rojo o Cmd+W) y vuelve a abrir la app desde el Dock o Aplicaciones, no sale ninguna ventana.

## Causa (parte reproducida y parte no)

En macOS cerrar la última ventana no cierra la app (`window-all-closed.mjs`: en `darwin` no sale) y reabrirla dispara `activate`. Ese camino **nunca pasaba por `openBotInicio`** (referencias del `main.mjs` de la 0.1.1 / del árbol con el parche 06):

1. `activate` (`main.mjs:3032-3039` / `3032-3035`): `if (appWindows().length === 0) openWindowForLink();`. `appWindows()` (`main.mjs:144`) es `BrowserWindow.getAllWindows()` sin el panel de voz, así que cuenta también las ventanas **ocultas**. Si queda una (la de «parking» de los paneles del navegador, `main.mjs:159`; la de «Cambiar servidor…»; cualquier auxiliar), la cuenta no es 0 y `activate` no hace nada: **no sale ventana**. Reproducido: con una auxiliar oculta viva, cerrar y activar deja 0 ventanas visibles (`estado` = solo la auxiliar, `visible:false`; 0 ventanas nuevas).
2. `openWindowForLink` (`main.mjs:3028-3031`): `createWindow({ deferNavigation: homeWindow.current().kind !== "computer" })` y `showHome()`, la «casa» del servidor local/nube de la base (`home-window.mjs:576`), que en OpenBot no existe: la ventana no pasaba por la capa de carga ni por la dirección guardada. Dependía de que `showHome()` terminara llevando a OpenBot.
3. `revealForLink` (`main.mjs:220-225`), que usan `second-instance` (`main.mjs:250-260`) y los enlaces: `activateExistingWindow(appWindows())` enseñaba **la primera ventana viva, aunque fuera la auxiliar oculta** (ventana vacía, sin URL) y no creaba la principal. Reproducido con la segunda instancia y una auxiliar oculta.
4. Ventana principal oculta o minimizada + `activate`: no se enseñaba (la cuenta de ventanas no era 0).

**Lo que no se ha podido confirmar:** el caso simple (cerrar la única ventana y activar, sin ninguna ventana oculta) **sí funcionaba** en Linux con el árbol parcheado (sale una ventana nueva con la capa y la web, por el camino `showHome()` → `navigateMainWindow` → `abrirWeb` del parche 06). No se sabe qué ventana oculta tiene la app de Dani en su Mac, ni si `showHome()` se queda esperando allí (nube, llavero). El parche 07 elimina las dos dependencias (cuenta de ventanas ocultas y `showHome()`), así que cubre ambas; si en el Mac sigue fallando, hace falta el registro `~/Library/Logs/OpenBot` de ese momento.

## Arreglo: parche `07-reabrir-desde-el-dock` (16 líneas cambiadas en `main.mjs`; entre todos los parches, 97 de las 150 permitidas) y `overlay/electron/openbot-inicio.mjs`

- Nuevo `openBotInicio.reabrir()`: si la ventana principal está viva se muestra y se enfoca (la restaura si estaba minimizada); si no, llama a `crear()` (`createWindow({ deferNavigation: true })`, dependencia nueva) y a `navegar(origen())`: capa de carga y dirección guardada o por defecto. Solo cuenta la ventana principal.
- `main.mjs`: `openWindowForLink = () => void openBotInicio.reabrir()`; `activate` llama a `openWindowForLink()`; `revealForLink` (segunda instancia, enlaces) pasa por ahí en vez de `activateExistingWindow(appWindows())`. Ya no se llama a `showHome()` ahí.
- Se hizo un parche nuevo y no se amplió el 06 para que cada parche cuente una cosa. El 06 no se había publicado: los dos salen juntos en la 0.1.2.

## Pruebas

Hook de prueba `fixtures/hook-mac.cjs`: bloquea `app.quit()` salvo la orden `salir` (Cmd+Q) para imitar a macOS, y por stdin cierra, activa (`app.emit("activate")`), oculta, minimiza, crea una auxiliar oculta y da el estado de las ventanas.

| Caso | Sin el parche 07 | Con el parche 07 |
|---|---|---|
| (a) cerrar y activar, sin auxiliares | sale ventana (por `showHome()`) | una ventana principal visible; capa de carga con píxeles y luego la web |
| (a′) cerrar y activar con una auxiliar oculta viva | **0 ventanas visibles** (falla) | una principal visible, la auxiliar sigue oculta, capa y luego la web |
| principal oculta o minimizada + activar | **no se muestra** (falla) | se muestra la misma, sin ventana nueva |
| (b) segunda instancia (mismo `--user-data-dir`) tras cerrar, con auxiliar oculta | **falla** (no sale ventana principal) | una principal visible con la capa y la web; la auxiliar sigue oculta |
| (c) Cmd+Q y volver a abrir | pasa | pasa (la app sale con código 0; la segunda arranca con capa y luego la web) |
| activar con la ventana ya abierta | — | no abre otra |

(a) también repetido con el **servidor real** (`https://hermesbot-next-production.up.railway.app`, sin servidor falso): primera apertura con la capa y la web; cerrar (la app sigue viva, `quit` bloqueado); activar → ventana nueva con la capa de carga y la web de Railway; 1 ventana visible.

Suite: `node --test "openbot-mac/test/*.test.mjs"`: **110 pruebas, 110 pasan, 0 saltadas** (antes 102; nuevas: 4 de humo «reabrir» en `smoke.test.mjs` y 3 estáticas en `reabrir.test.mjs`). `spec gate` 5/5; `doctor` sano.

## Sin verificar (necesita el Mac)

- Criterio 32: con el `.dmg` 0.1.2 (el mismo que lleva el parche 06), cerrar con el botón rojo o Cmd+W y abrir desde el Dock o Aplicaciones, y tras Cmd+Q. El `activate` real de macOS, y qué ventanas ocultas hay en esa app, no se han visto.
