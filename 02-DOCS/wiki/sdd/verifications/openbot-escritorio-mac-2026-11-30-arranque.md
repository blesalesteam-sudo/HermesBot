---
type: verification
title: Verificación — openbot-escritorio-mac (pantalla de carga al instante y sin llavero, 0.1.1) — 2026-11-30
description: Causa raíz de la pantalla en blanco, la lentitud y el aviso del llavero de OpenBot 0.1.0 en el Mac, el parche 05 que lo arregla y la evidencia en Linux, con el app.asar real del .dmg.
tags: [sdd, verification, debug]
timestamp: 2026-11-30T18:00:00Z
topic: sdd
slug: openbot-escritorio-mac
source_state: 9f80ba8 + los cambios del commit «Fase 1 (Mac): pantalla de carga al instante y sin llavero en el arranque (0.1.1)»
---

# Verificación — openbot-escritorio-mac, arreglo del arranque (0.1.1) — 2026-11-30

Máquina: Linux 6.12, Node 24, Electron 43.5.0, commit fijado `83d18e3af95960a9791aacd662c0d6e38a929934`. Sigue sin ser un Mac: **no se ha generado ningún `.dmg`** y lo de macOS (llavero real, GPU) queda sin verificar.

## Lo que pasó (0.1.0, Dani en su Mac)

a) Al iniciar, la ventana en blanco; no se ve `openbot-cargando.html`. b) Muy lenta. c) Aviso del llavero «OpenBot Safe Storage» pidiendo contraseña; no la acepta y Dani pulsa Denegar.

## Causa raíz (sobre el `app.asar` real del `.dmg`, `dmg/asar/electron/main.mjs`)

1. **No existe ninguna ventana hasta el final del arranque.** El parche `03` puso `startupScreen = true ? null : …` (línea 2810), así que la base no crea ventana propia, y la única llamada que crea la ventana y la pantalla de carga es `openBotInicio.start()` (línea 3031), la última cosa de `app.whenReady()` (línea 2791). Antes hay `await`s: `evictStartupCacheOnce` (2792), `bootHeadStart.take("credentials")` (2856), `saveSecureCredentials` (2861), `secureComposioConfig`/`secureWorkspaceConfig` (2868-2869), `ensurePhoneSecretIdentity` (2876), `organizationEntry.restore()` (3026), `deliverOrganizationEntry()` (3029) y `cloudEntry.ready()` (3030). Mientras no acaban, el Dock enseña la app sin ventana.
2. **El llavero se toca antes de todo eso y bloquea.** `bootHeadStart.start()` (línea 2818) lanza `loadSecureCredentials()` (370), que llama a `safeStorage.isAsyncEncryptionAvailable()` (373). En macOS eso abre el elemento «OpenBot Safe Storage» del llavero: sin firma de desarrollador sale el aviso y el `await` no vuelve hasta que la persona responde. Otros sitios del mismo almacén: 390/394 (`saveSecureCredentials`), 797 (`cloudEncryption`), 882-885 (cuenta de la nube), 2717 (`saveWorkspaceCredential`). Aparte, **Chromium cifra las cookies del perfil con esa misma clave** en macOS, así que aunque no se llamara a `safeStorage` el aviso saldría al guardar la cookie de sesión.
3. **Las pruebas no lo veían:** el humo corría con `app.isPackaged === false`, y casi todo lo anterior va dentro de `if (app.isPackaged)` o depende del llavero real. Con `isPackaged` simulado y el llavero «esperando contraseña», la 0.1.0 **no abre ninguna ventana** (reproducido, abajo).
4. **Trabajo de la base que seguía vivo tras el parche `03` y no hace falta:** al abrir la web, `railChanged()` → `ownHome.refresh()` (vía `railList`, main.mjs 2610 → 2608) y `serverLending.offer(win)` en `did-finish-load` (2047) pedían `/api/auth/session` y `/.well-known/openmausbot/environment` al servidor remoto, tres rondas antes y justo después de la web, compitiendo con ella (y el servidor de Railway tiene peticiones al azar de unos 33 s de TTFB, medido por el orquestador). Además `companionE2E.start()`, `refreshSharedComputersAllowed` (`/api/config` local), `oneHome.kick()`, `homeWindow.refresh()` y `teamLinks`/`togetherBackground`. No hay `setInterval` en `main.mjs`: no había sondeo periódico, solo en el arranque y en cada navegación.
5. **La lentitud**, por tanto, tiene tres partes: la espera del llavero (a), esas peticiones propias y el TTFB del servidor (fuera de la app). `evictStartupCacheOnce` borra la caché HTTP solo al cambiar de versión (aceptable una vez; ahora va en paralelo). `createWindow` ya nace con `show: true` y `backgroundColor` del tema en macOS (sin `waitsForSkinSync`, solo Windows); en macOS no se aplica `linuxSoftwareRendering`, no hay `appendSwitch` que desactive la GPU ni devtools abiertas. Esos puntos no eran la causa.

## Arreglo: parche `05-arranque-rapido` (71 líneas cambiadas en `main.mjs` de las 150 permitidas)

- `environmentsState = environmentsStore.read(); openBotInicio.start();` es lo primero de `whenReady`, sin esperar a nada: la ventana (con `backgroundColor` del tema) y `openbot-cargando.html` salen antes de cualquier trabajo; luego el overlay navega a la web.
- Llavero: `safeStorage` ya no se importa de Electron; lo sustituye un objeto que dice «no disponible» y falla al instante en cifrar/descifrar (todos los sitios 373-885 y 2717 quedan inertes, sin esperas ni reintentos). `bootHeadStart` da credenciales `{}` y no se adelanta (`bootHeadStart.start()` fuera). Sin `--use-mock-keychain` (se quitó: cifraría la cookie de sesión en disco con una clave fija, una rebaja de seguridad que no compensa; el aviso del llavero no era la causa de nada, y Dani ya lo resolvió). Las cookies siguen cifradas con el llavero de macOS: «OpenBot Safe Storage» sale una vez y se acepta con «Permitir siempre».
- Fuera del arranque: `secureComposioConfig`, `secureWorkspaceConfig`, `ensurePhoneSecretIdentity`, `companionE2E.start()`, `refreshSharedComputersAllowed`/`sharingController`/`cloudSync.start`, `organizationEntry.restore`, `deliverOrganizationEntry`, `cloudEntry.ready`, `teamLinks.ready`, `togetherBackground.start`, `oneHome.kick`/`homeWindow.refresh`/`ownHome.kick`, `homeWindow.navigated`/`placesTogether.navigated`, `railChanged` (vacío) y `serverLending.offer`. Ya estaban quitados por el `03`: servidor local, CUA, nube (`ensureCloudAccount().start`), escritorio gestionado, protocolo `openmausbot`, `loginItem`.
- `evictStartupCacheOnce` pasa de `await` a `void` con `.catch` (en paralelo, sin frenar la ventana ni los manejadores de sesión).
- Se mantiene: URL por defecto, la guardada gana, `Cambiar servidor…`, error con «Reintentar», enlaces externos al navegador, sin actualizador ni analítica (todo cubierto por el humo anterior, en verde).
- Versión: el build no lleva una versión propia (`0.0.0` del parche `01`); la pone el tag, `openbot-mac-v0.1.1`.

## Evidencia: tiempos medidos (xvfb, servidor falso que tarda 5 s, `isPackaged` simulado)

| Caso | 0.1.0 (HEAD `9f80ba8`) | 0.1.1 |
|---|---|---|
| Llavero esperando contraseña | **ninguna ventana en 20 s** (1 llamada a `isAsyncEncryptionAvailable`) | ventana 0,56–0,76 s, pantalla de carga 1,05–1,2 s, web a los 5 s; 0 llamadas |
| Llavero denegado | ventana 0,74 s, carga 1,16 s | ventana 0,57–0,73 s, carga 1,06–1,18 s; 0 llamadas |
| Sin llavero simulado | ventana 1,14 s, carga 1,21 s | ventana 0,77 s, carga 1,23 s |
| Peticiones al servidor en 30 s (servidor rápido) | 7 (`/api/auth/session` ×3, descriptor ×3, `/`) | 1 (`/`) |

Tiempos desde el lanzamiento de `xvfb-run` (incluye ~0,5 s de Electron); en el humo se mide desde el primer evento de la app y el tope es 2 s. En un Mac real el llavero y el disco tardan más, y es justo lo que ahora va detrás de la ventana. **No medido en un Mac.**

## Stack gate

- `node --test "openbot-mac/test/*.test.mjs"` (con `actionlint` en el PATH) → **97 pruebas, 97 pasan, 0 fallan, 0 saltadas** (con `actionlint`), 48 s; la de humo con `xvfb` se ejecutó.
- Nuevas: `arranque.test.mjs` (orden estático, sin `safeStorage`, sin sondeos), la prueba «empaquetada, con el llavero esperando…» de `smoke.test.mjs` (hook con `OPENBOT_HUMO_EMPAQUETADO` y `OPENBOT_HUMO_LLAVERO`), y `patches.test.mjs`/`patched-tree.test.mjs` con cinco parches.
- `npx -y @ericrisco/rsc@4.2.1 spec gate` → 5/5 pass (`openbot-escritorio-mac.md`: 8 puntos abiertos, 8 tipados); `doctor` → `healthy: true`.

## Sin verificar

- El aviso del llavero por las cookies en macOS (sale una vez; criterio 26): lo comprueba Dani con la 0.1.1.
- El tiempo hasta la primera ventana en el Mac de Dani, y el TTFB de Railway (fuera de la app).

## Lentitud en chats y menús: es del servidor, no de la app

Mediciones del orquestador (2026-11-30), desde el box, que sale por un proxy; referencia: `backboard.railway.com` responde en ~0,10 s desde el mismo sitio.

- Dani confirma que la web en el navegador va igual de lenta.
- Con conexión reutilizada (HTTP/2): 40 peticiones seguidas a `/manifest.webmanifest`, media 0,29 s, máximo 0,58 s. Con conexión nueva: 0,50–0,79 s.
- Parones esporádicos en conexiones nuevas: ~4 de ~85 peticiones tardaron 9 s (8,8 s solo en el TLS) o 33 s de TTFB (`/`, `/assets/index-*.js`, `/api/bots`).
- Sin compresión: `/assets/styles-CQziCPfb.js` (1.215.990 bytes) y `/assets/styles-Bm8sDF07.css` (385.871 bytes) viajan sin gzip ni brotli (`edge.mjs` es un túnel TCP y el servidor no comprime). La caché está bien: assets con `max-age=31536000, immutable`; el HTML, `no-cache`.
- Un solo servicio de Railway ejecuta OpenMausBot + Hermes + el oyente de WhatsApp (`start.sh`), sin región fijada en `railway.json`.

Estos arreglos son del servidor y quedan fuera del alcance de la app de Mac (fase de mejora / `hermesbot-next`). No se ha tocado Railway desde aquí.
