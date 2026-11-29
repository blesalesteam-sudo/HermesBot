---
type: spec
title: Spec — Ventana de OpenBot en el Mac
description: Contrato implementable de la app de Mac de OpenBot (carcasa Electron de OpenMausBot con parches propios, abre el servidor de Railway, .dmg sin firma por GitHub Actions).
tags: [sdd, spec]
timestamp: 2026-11-29T23:30:00Z
topic: sdd
slug: openbot-escritorio-mac
status: borrador
---

# Spec — Ventana de OpenBot en el Mac

> Slug: `openbot-escritorio-mac` · Status: borrador, a la espera de Dani (la versión corta del 2026-11-29 estaba aprobada; esta la concreta y añade decisiones nuevas, marcadas como propuestas) · Created: 2026-11-29
> Inherits: [constitution](../constitution.md) (ratificada v1.0.0, 2026-11-29)
> Sustituye a `escritorio-electron.md`, que se hizo sobre la beta antigua.
> Fuente de los hechos sobre la carcasa: `02-DOCS/wiki/openbot/investigacion-fase0.md` y una lectura del código de OpenMausBot en el commit fijado `83d18e3af95960a9791aacd662c0d6e38a929934` (el mismo `OMB_COMMIT` de `hermesbot-next/Dockerfile`), hecha el 2026-11-29. Nada de esto se ha ejecutado todavía: esta máquina es Linux.

## Problema y por qué

Dani y Ezequiel usan OpenBot en el navegador, contra el servidor compartido de Railway. Quieren abrir lo mismo desde un icono del Mac, con el nombre y el logo de OpenBot, cada uno con su usuario, sin depender de tener el navegador delante y sin que una app de otros se cuele en su Dock o se actualice sola desde otra casa.

## El coste de no construirlo

El Mac solo tiene el navegador o el instalador público de OpenMausBot. Ese instalador lleva otro nombre y otro icono, arranca un servidor propio en el Mac (otro cerebro, no el Hermes de Railway), guarda datos en `~/.openmausbot` y se actualiza solo desde el GitHub de sus autores. Sin la ventana propia, o se acepta esa marca ajena en el Dock, o se vive en una pestaña.

## La alternativa más barata

Anclar la web al Dock desde Safari («Añadir al Dock», macOS 14 o posterior) o dejar una pestaña fija. Cuesta cero líneas, cubre a las dos personas y al mismo servidor, y las dos mantienen la misma sesión web. No basta si se quiere un icono propio, una ventana sin barra de navegador que abra siempre el servidor y avisos del Centro de notificaciones del Mac con la app abierta. **Esa alternativa sigue siendo válida si la construcción tropieza en la primera tarea del plan** (ver «Puntos a clarificar»): la spec no obliga a perseguirla a cualquier precio.

## Objetivos

- **Alcance de la fase 1 (aclaración de Dani, 2026-11-29):** el `.dmg` es EXACTAMENTE la estructura que hoy tiene la web de OpenBot en Railway (`hermesbot-next`): la ventana muestra esa web tal cual, con la misma interfaz, los mismos usuarios y el mismo servidor, sin añadir ni cambiar funciones. Solo se añade lo imprescindible para ser una ventana: pedir, guardar y cambiar la dirección del servidor, abrir enlaces externos en el navegador, no actualizarse sola, nombre e icono, y los avisos nativos que la base ya trae. Las mejoras van en una fase posterior (ver «Fuera de alcance de la fase 1»).
- Dani abre un icono en el Mac y ve la misma pantalla que la web de OpenBot.
- Ezequiel, en su Mac, entra con su usuario y ve el mismo trabajo.
- El motor es el del servidor (Hermes con la suscripción de OpenAI). La ventana no arranca nada en el Mac.
- El Dock y el menú dicen OpenBot y enseñan el logo de OpenBot.
- Se instala arrastrando un `.dmg` a Aplicaciones, sin firma de Apple en este ciclo, y lo construye y publica un workflow de GitHub Actions lanzado a mano.

## Fuera de alcance de la fase 1 (para la fase de mejora)

Aclaración de Dani, 2026-11-29: primero la ventana idéntica a la web de Railway. Nada de esto se construye ahora; queda anotado para una spec posterior, que se escribirá cuando Dani la pida:

- Lo mejor de **Hermes Agent**: capacidades del agente que hoy no se ven en la web de OpenBot.
- Lo mejor de **OpenMausBot**: lo que su app tiene y la web de OpenBot no (varios lugares o servidores en una barra lateral, copia local, atajo global de dictado, abrir al iniciar sesión, control del ordenador, etc.). La carcasa trae parte de esto y la fase 1 lo **desactiva**.
- Lo mejor de **openbot.run**.
- Un autoactualizador propio, firma y notarización de Apple, y Windows/Linux (ya diferidos más abajo).

Regla para la fase 1: si algo no está en la web de Railway, no aparece en la ventana, salvo lo imprescindible de la lista del objetivo.

## Fuera de alcance

- No se reescribe la carcasa ni la pantalla. Se descarga la carcasa de OpenMausBot en el commit fijado y se le aplican parches pequeños (igual que ya hace el Dockerfile con el servidor).
- No se reparte el `.dmg` publicado de OpenMausBot ni se deja ninguna ruta de actualización hacia su GitHub.
- No se arranca un segundo motor ni un servidor local en el Mac. Sin servidor, la ventana lo dice; no inventa un chat local.
- No se firma con una cuenta de pago de Apple ni se notariza (constitución, principio 12). Esos dos pasos quedan comentados en el workflow para el futuro.
- Sin autoactualizador en este ciclo: una versión nueva se instala bajando el `.dmg` nuevo.
- No se hace la app del iPhone (está en `openbot-iphone.md`) ni Windows ni Linux.
- No se toca `web/` (beta antigua) ni Railway. Lo que hay bajo `hermesbot-next/` no cambia en esta spec (ver «Dónde vive el código»).
- Dictado de Apple (el ayudante Swift de la base), control del ordenador, motor de navegador de los bots, túneles y cuentas de la nube de OpenMausBot: no se empaquetan. La ventana usa el dictado y el micrófono que ya ofrece la página del servidor.

## Usuarios y contexto

Dani y Ezequiel, cada uno en su Mac, con usuario propio ya creado en el servidor. No programan. Instalan arrastrando un archivo y siguen un texto corto en español si macOS se queja.

## Qué podrá hacer el usuario

1. Bajar `OpenBot-<versión>-universal.dmg` de GitHub Releases del repo `blesalesteam-sudo/HermesBot`, arrastrar OpenBot a Aplicaciones y abrirla (con el paso extra de macOS, descrito en la ficha de la release).
2. La primera vez, escribir la dirección de su OpenBot de Railway en una pantalla de inicio, en español. La app comprueba que es un OpenBot y la guarda.
3. Entrar con su usuario y su contraseña en la pantalla del servidor, y usar el chat, los bots y los adjuntos como en la web.
4. Cerrar y volver a abrir la app sin tener que entrar otra vez mientras la sesión del servidor siga viva.
5. Cambiar la dirección más tarde desde el menú (`OpenBot > Cambiar servidor…`).
6. Hacer clic en un enlace externo y verlo abrirse en el navegador del sistema, no dentro de la ventana.
7. Recibir avisos del Centro de notificaciones del Mac mientras la app esté abierta (ver «Avisos»).

## Qué resultado obtiene

La referencia es la web de OpenBot que ya usan, no un dibujo nuevo.

- El Dock y la barra de menús dicen **OpenBot** y enseñan el logo de OpenBot (el de `hermesbot-next/overlay/scripts/logo/gen-openbot-logo.mjs`, variante `mac`; el mismo trazo que `OpenBotMark.tsx` y `/openbot-logo.svg`).
- La ventana no añade nada a la web: ni barra lateral de lugares (no aparece «Este Mac» ni otros servidores), ni atajo global de dictado, ni «abrir al iniciar sesión» en el menú. Lo único propio de la ventana es `OpenBot > Cambiar servidor…` y la pantalla donde se escribe la dirección.
- Tras entrar, la lista de bots y el chat son los del servidor, los mismos que en la web.
- Lo que escribe uno lo ve el otro sin recargar, igual que en la web.
- Si el servidor no contesta, se lee un aviso en español con «Reintentar» y «Cambiar servidor…», y no aparece un chat vacío hecho en el Mac.
- No existe `~/.openmausbot` ni se abre ningún puerto en el Mac por usar la app.

## Qué debe respetar

- La web sigue igual. Esta ventana no la sustituye ni cambia el servidor.
- Una sola suscripción, la del servidor; Hermes con OpenAI como motor de inicio (principios 4 y 5).
- No se reescribe la base: solo parches pequeños y archivos nuevos (principio 1). Subir de versión de OpenMausBot es cambiar `OMB_COMMIT` en `hermesbot-next/Dockerfile`; el script del Mac lee ese mismo valor, no hay dos.
- El nombre y la mascota de la base (`OpenMausBot`, `MausBot`) no se usan como marca de este producto. Se conservan `LICENSE` y `NOTICE` de la base dentro de la app (Apache-2.0).
- Todo texto nuevo que vea una persona, también los errores, va en español y en frases cortas (principio 7).
- Sin claves en el repositorio ni en el workflow en claro (principio 11). Sin firma de pago ni notarización (principio 12).
- Commits sin emoji y sin `Co-Authored-By` de una IA (principios 9 y 10). Rama y pull request (principio 8).

## Decisiones de diseño (propuestas; las ratificables van al diario)

### D1. Dónde vive el código: carpeta `openbot-mac/` en la raíz

- `openbot-mac/scripts/` (descargar, parchear, construir), `openbot-mac/patches/` (parches sobre la carcasa), `openbot-mac/overlay/` (archivos nuevos: pantalla de inicio, textos en español, icono generado), `openbot-mac/test/`.
- **Por qué no dentro de `hermesbot-next/`:** `hermesbot-next/railway.json` tiene `watchPatterns: ["/hermesbot-next/**"]`. Cualquier archivo que se añada ahí redespliega el servidor de Railway aunque no cambie nada del servidor, y está prohibido tocar Railway. Una carpeta hermana evita ese riesgo sin coste.
- Lo que sí se comparte se lee, no se copia: `OMB_COMMIT` sale del Dockerfile, y el logo sale de `gen-openbot-logo.mjs`.

### D2. Cómo se reutiliza la carcasa: parches sobre el commit fijado

Qué hay en la carcasa (leído): `electron/` (≈ 3.100 líneas solo en `main.mjs`), `electron-builder.yml`, `package.json` con `"main": "electron/boot.mjs"`. Ya sabe abrir un servidor https remoto (`activeRemote(...)` → `win.loadURL(remote.origin)`), tiene `server-probe.mjs` y `server-address.mjs`, avisos nativos (`desktop-notifications.mjs`) y enlaces externos (`setWindowOpenHandler` → `shell.openExternal`, `will-navigate` bloqueado salvo servidores guardados).

Lo que arranca por defecto y no queremos: un servidor local en `127.0.0.1`, la nube de OpenMausBot (`ensureCloudAccount`), el control del ordenador (CUA), el motor de navegador, túneles, el actualizador, el dictado Swift.

Se aplican **cuatro parches** en `openbot-mac/patches/`, con `patch -p1 --batch --fuzz=0`, y archivos nuevos en `overlay/`:

| Parche | Qué hace |
|---|---|
| `01-identidad` | `package.json` (nombre, descripción, versión por defecto) y `electron-builder.yml`: `appId: com.openbot.mac`, `productName: OpenBot`, `artifactName: OpenBot-${version}-${arch}.${ext}`. Quita `protocols: openmausbot` (no ha de robar el esquema de la app de ellos) y los textos de permisos que no usamos; deja solo el del micrófono, en español. |
| `02-sin-actualizador` | Quita `publish:` (apunta a `milind-soni/OpenMausBot`) y por tanto `app-update.yml`; hace inocuos `startUpdater(...)` y el registro de sus IPC en `main.mjs`; retira `afterPack` y las `extraResources` de piezas que no empaquetamos. |
| `03-abrir-openbot` | En el arranque empaquetado no inicia servidor local, ni CUA, ni la nube, ni el escritorio gestionado; carga la dirección guardada (como entorno remoto activo de la base) o, si no hay, la pantalla de inicio de `overlay/`. Añade `OpenBot > Cambiar servidor…`. |
| `04-mac-dmg` | `mac.target` solo `dmg`, `arch: universal`, sin `notarize` ni `hardenedRuntime`, con firma ad hoc (ver D4). |

Regla de tamaño, para que siga siendo «parches pequeños»: entre los cuatro, **como mucho 150 líneas cambiadas en `electron/main.mjs`**. Si el parche `03` no cabe en eso (la base está pensada para arrancar su servidor y puede estar entrelazada), se detiene la construcción, se anota en `decisions.md` y se vuelve a Dani con dos salidas: la entrada propia mínima (un `electron/openbot-main.mjs` nuevo que reutiliza `server-probe`, `server-address`, `desktop-notifications` y `window-state`, y `package.json#main` que apunta a él) o la alternativa más barata (Dock desde Safari). No se decide sola.

### D3. La dirección: primera vez, guardada, cambiable

- Sin dirección guardada, la ventana muestra una pantalla de inicio (overlay) con un campo y el ejemplo `https://tu-openbot.up.railway.app`. No hay dirección por defecto escrita en el código ni en el repositorio.
- Validar reutiliza `probeServer` y `parseServerInput` de la base (`server-probe.mjs`, `server-address.mjs`): sirven tal cual, porque `GET /.well-known/openmausbot/environment` es el descriptor que nuestro servidor conserva (`99z-entrar-y-perfiles.patch`). Dos cosas se **añaden** por encima, no se reescriben: los mensajes de problema (`CONNECT_PROBLEM_KEYS`) llegan en español, y se rechaza todo lo que no sea https, salvo `localhost` y red privada que la base ya admite para pruebas.
- Una dirección buena se guarda en la carpeta de datos de la app (`~/Library/Application Support/OpenBot/`) y se abre. Una mala deja el campo y dice qué pasa («no llega», «no es un OpenBot», «certificado»). No se guarda nada.
- Al arrancar, la dirección guardada se mira con `serverAnswers` (base). Si no contesta: aviso en español, «Reintentar» y «Cambiar servidor…». No se borra sola.

### D4. Formato del `.dmg`: **universal**

- Decisión: **un solo `.dmg` universal** (`arm64` + `x64`).
- Por qué la base no lo hace: su `electron-builder.yml` dice «dos archivos, no uno universal: la app es específica de la arquitectura». Esa razón son las piezas nativas por arquitectura (control del ordenador, motor de navegador, DuckDB, `cloudflared`, ayudante Swift). **Ninguna entra en nuestra ventana** (parche `02`), así que lo único que mezcla `electron-builder` es el propio Electron, que lo soporta de fábrica. Un archivo para dos personas con dos Mac distintos ahorra la pregunta «¿cuál bajo?». Coste: un `.dmg` mayor (Electron dos veces).
- Plan B ya decidido: si el `.dmg` universal no se puede construir en el runner, el workflow pasa a `arm64` y `x64` por separado con el mismo nombre más `-arm64` / `-x64`. No hace falta nueva aprobación, pero se anota.
- Firma ad hoc: los binarios arm64 sin ninguna firma pueden no abrirse en Apple silicon («está dañada») si se modifican tras empaquetar. La spec admite la firma **ad hoc** (`identity: "-"`, sin cuenta ni certificado) para que arranque. Eso no es firma de Apple ni notarización y no contradice el principio 12. Si el primer `.dmg` real no abre ni con ese paso, se anota como problema, no se oculta.

### D5. Release por GitHub Actions: `.github/workflows/release-mac.yml`

- Solo `workflow_dispatch`, con entrada `version` obligatoria, forma `X.Y.Z` (se rechaza cualquier otra). **Ningún** disparador de `push`, `pull_request` ni `schedule`.
- Un trabajo previo en `ubuntu-24.04` ejecuta las pruebas de `openbot-mac/`; el de construcción corre en `macos-15` (la base usa ese runner para su Mac) y `needs` del primero.
- Construye con `electron-builder` y el número de la entrada (`-c.extraMetadata.version`), saca `OpenBot-<versión>-universal.dmg` y su `.sha256`, y crea el release `openbot-mac-v<versión>` en el repositorio `blesalesteam-sudo/HermesBot` con `gh release create` (permiso `contents: write`, sin otros). Falla si el tag ya existe.
- La ficha del release está en español: cómo instalar y cómo abrir un programa sin firma en macOS 15 o posterior (Ajustes del Sistema > Privacidad y seguridad > «Abrir igualmente»; el clic derecho > Abrir ya no basta en macOS 15, según la documentación de Apple, sin comprobar aquí) y la línea de Terminal `xattr -dr com.apple.quarantine /Applications/OpenBot.app` como último recurso.
- Un bloque **comentado** deja los pasos de firma y notarización (`CSC_LINK`, `CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` como secretos de GitHub y `notarize: true`). Sin valores.
- Detalle que hay que respetar al hacerlo: GitHub solo deja lanzar a mano un workflow que ya está en la rama por defecto. **La primera release solo puede salir después de fusionar la pull request** que añade el workflow. Hasta entonces se prueba con la construcción local y las pruebas de Linux.

### D6. Avisos

- Hecho leído en la carcasa: la página, cuando corre en la ventana de la app, usa `window.ogb.desktopNotifications.show(...)` (permitido también para páginas remotas por `REMOTE_SAFE` en `preload.cjs`), y `main` lo muestra con `Notification` de Electron en el Centro de notificaciones, con el icono del bot, y al hacer clic abre esa conversación (`desktop-notifications.mjs`, `src/lib/notify.ts`).
- Por tanto: **con la app abierta (ventana visible, en segundo plano o cerrada pero con la app viva en el Dock) los avisos nativos del Mac están previstos por la base.**
- **No hay aviso con la app cerrada del todo.** El Web Push de `openbot-sw.js` (el del iPhone) necesita un servicio de empuje del navegador que Electron no trae; no se ha probado aquí y no se promete. Para ese caso siguen los avisos por WhatsApp o Telegram ya decididos (`openbot-avisos.md`).

## Cómo lo demuestra

Por orden de dónde se puede comprobar:

**En Linux (sin Mac), automático, en el CI y a mano:**

1. `node --test "openbot-mac/test/*.test.mjs"` pasa (detalle en «Tests»). Ojo: en Node 24 `node --test <carpeta>` no recorre la carpeta, la toma como un archivo y falla; hay que pasar el patrón de archivos entre comillas, como hace el workflow y `npm test` en `openbot-mac/`.
2. Los cuatro parches se aplican **limpios** sobre el commit fijado (`--fuzz=0`, sin `.rej` ni `.orig`), y el árbol parcheado cumple las aserciones de la tabla de criterios.
3. Una prueba de humo con Electron bajo `xvfb` contra un servidor falso con el descriptor de OpenBot: pantalla de inicio, dirección guardada, cookie persistente tras reiniciar, enlace externo desviado.
4. Se guarda la salida de todo en `02-DOCS/wiki/sdd/verifications/` al cerrar (ver «Verificación»).

**En un Mac, a mano, una vez (Dani, con el primer `.dmg` real):** pasos 5 a 9 de «Criterios de aceptación».

**No se exige** generar el `.dmg` en la máquina donde se escribió la fase 0 ni esta: no es un Mac.

## Tests (qué y con qué)

Sin dependencias nuevas salvo lo mínimo: `node:test` (Node 24, como el Dockerfile). Se lanzan con `node --test "openbot-mac/test/*.test.mjs"` (desde la raíz) o `npm test` (desde `openbot-mac/`). La carpeta `openbot-mac/test/`:

- Necesitan red la primera vez (descargan la carcasa de GitHub, unos 15 s). La descarga y el árbol parcheado se guardan en `openbot-mac/.trabajo/pruebas/` y se comparten entre archivos de prueba; el parcheado se rehace solo si cambian parches, overlay o scripts. Borrar `.trabajo/` lo fuerza todo de nuevo.
- `smoke.test.mjs` es la lenta (unos 12 s de arranques de Electron, más si es la primera vez). **Se salta con `OPENBOT_SALTAR_HUMO=1`**, y se salta sola, diciendo el motivo, si no es Linux, falta `xvfb-run` o falta el binario de Electron (`node node_modules/electron/install.js`).
- `ayuda.mjs` y `fixtures/` son apoyo, no pruebas. Los archivos `*.node-test.mjs` de la base los ejecuta `base-tests.test.mjs` con su propio `node --test`.


| Test | Qué comprueba |
|---|---|
| `fetch.test.mjs` | El script lee `OMB_COMMIT` de `hermesbot-next/Dockerfile`, descarga ese commit y falla si el `HEAD` descargado no coincide. |
| `patches.test.mjs` | Aplica `patches/*.patch` en orden sobre una copia limpia del commit fijado con `patch -p1 --batch --fuzz=0`: salida 0, sin `.rej`/`.orig`, sin parche que solo aplique con desfase. Aplicarlos dos veces falla (no son idempotentes a propósito). |
| `patched-tree.test.mjs` | Sobre el árbol parcheado: `appId === "com.openbot.mac"`, `productName === "OpenBot"`, no hay `publish`, no aparece `milind-soni` ni `openmausbot://` en `electron-builder.yml` ni `package.json`, `mac.target` es solo `dmg` universal, no hay `extraResources` de CUA/navegador/DuckDB/cloudflared, y `startUpdater(` no se ejecuta. También: como mucho 150 líneas cambiadas en `main.mjs`. |
| `start-url.test.mjs` | La validación de dirección con un `fetch` falso: https válido y con descriptor → guardada; `http://` público → rechazada; respuesta sin `environmentId` → «no es un OpenBot»; caída → «no llega»; todos los mensajes en español. Reutiliza `probeServer` de la base, sin copiarlo. |
| `icon.test.mjs` | El icono generado desde `gen-openbot-logo.mjs` es PNG de 1024×1024 y no es el de la base (`build/icon.icns` de OpenMausBot). |
| `workflow.test.mjs` | `release-mac.yml`: solo `workflow_dispatch` con `version`; `contents: write` y nada más; runner `macos-15`; patrón `X.Y.Z`; el bloque de firma está comentado y sin valores; la ficha dice los pasos de macOS en español. Pasa `actionlint` si está instalado en el CI. |
| `base-tests.test.mjs` | En el árbol parcheado, pasan los tests de la propia base de lo que reutilizamos: `server-probe`, `server-address`, `saved-server`, `desktop-notifications` y `main-navigation` (`node --test` sobre sus `*.node-test.mjs`). |
| `alcance.test.mjs` | El parche `03` no deja entrar funciones que la web no tiene: sin barra lateral de lugares, sin atajo global de dictado, sin «abrir al iniciar sesión» y un solo elemento nuevo de menú, `Cambiar servidor…`. |
| `smoke.test.mjs` | Con `xvfb-run` y el Electron de la base: sin dirección guardada abre la pantalla de inicio; con un servidor falso en `http://127.0.0.1:<puerto>` abre su página; la cookie `Max-Age` que ese servidor pone sigue ahí tras cerrar y volver a abrir con la misma carpeta de datos; un `window.open` a un dominio externo llama a `shell.openExternal` y no abre ventana; no se crea `~/.openmausbot` ni se escucha ningún puerto de la app. El hook de prueba (`fixtures/hook-humo.cjs`, cargado con `-r`) sustituye `shell.openExternal` y cuenta ventanas; habla por stdout, sin abrir puerto de depuración. Con la dirección guardada caída vuelve a la pantalla de inicio sin borrar la dirección. Se puede saltar (ver arriba). |

## Comportamiento

- Camino normal: icono → (primera vez: dirección) → entrada con usuario y contraseña → el mismo chat que la web.
- Bordes: dos personas a la vez; volver a abrir y seguir dentro mientras la sesión viva; cambiar la dirección con una sesión abierta (la sesión de la dirección vieja no se manda a la nueva); cerrar la ventana no cierra la app (se comporta como una app de Mac); una sola instancia a la vez.
- Errores: servidor caído o dirección mala → aviso en español; contraseña mala → la rechaza el servidor y la ventana no la guarda ni la muestra; descriptor ajeno → «no es un OpenBot».
- La sesión es la del servidor (cookie con caducidad que fija el servidor, `Max-Age` en `serializeSessionCookie`). La ventana usa la sesión por defecto de Electron, que guarda cookies en disco. No guarda contraseñas.

## Criterios de aceptación

Cada uno es sí o no. `[Linux]` se comprueba en la máquina de desarrollo o el CI; `[Mac]` solo con el `.dmg` real.

1. **[Linux]** Given el commit fijado, When se descarga con el script, Then el `HEAD` es el `OMB_COMMIT` de `hermesbot-next/Dockerfile`.
2. **[Linux]** Given el árbol limpio de ese commit, When se aplican los cuatro parches en orden con `--fuzz=0`, Then salen con código 0, sin `.rej` ni `.orig`.
3. **[Linux]** Given el árbol parcheado, When se lee `electron-builder.yml`, Then `appId` es `com.openbot.mac`, `productName` es `OpenBot`, no existen `publish` ni `protocols`, y el texto `milind-soni` no aparece.
4. **[Linux]** Given el árbol parcheado, When se arranca, Then no se llama a `startUpdater` ni a ninguna descarga de actualización, y la configuración no genera `app-update.yml`.
5. **[Mac]** Given el `.dmg` instalado en Aplicaciones, When se abre, Then el Dock y la barra de menús dicen OpenBot con el logo de OpenBot, y no hay nada de «OpenMausBot» en el nombre de la app ni en `Acerca de`.
6. **[Mac]** Given una primera apertura sin dirección guardada, When se escribe la dirección del Railway de OpenBot, Then la ventana la valida, la guarda y abre la pantalla de entrada del servidor; y al cerrar la app y abrirla otra vez abre esa dirección sin preguntar.
7. **[Mac]** Given Dani con su usuario, When entra, cierra la app con ⌘Q y la abre otra vez dentro de la duración de la sesión del servidor, Then sigue dentro sin volver a escribir la contraseña. Lo mismo con Ezequiel en su Mac, con su usuario.
8. **[Mac]** Given Dani y Ezequiel con su usuario cada uno, When uno escribe, Then el otro ve esa frase en su ventana o en la web sin recargar.
9. **[Mac]** Given un enlace `https` a otra web dentro de un mensaje, When se hace clic, Then se abre en el navegador del sistema y la ventana de OpenBot no se mueve.
10. **[Mac]** Given una dirección guardada que no contesta (Wi‑Fi apagado o dirección imposible), When se abre la app, Then se lee un aviso en español con «Reintentar» y «Cambiar servidor…», y no se guarda ningún chat nuevo solo en ese Mac.
11. **[Mac]** Given la app abierta con la ventana en segundo plano y un bot que termina, When llega el aviso, Then sale en el Centro de notificaciones con el nombre del bot y, al pulsarlo, abre esa conversación. Given la app cerrada del todo, Then **no** se exige aviso (ver D6).
12. **[Mac]** Given el menú, When se elige `OpenBot > Cambiar servidor…`, Then se puede escribir otra dirección y pasa por la misma validación.
13. **[Mac]** Given la primera apertura del `.dmg` sin firma de Apple, When macOS avisa de desarrollador no identificado, Then la ficha del release permite abrirla con pasos del propio sistema, sin cuenta de pago de Apple.
14. **[Linux]** Given el repositorio, When se ve `.github/workflows/release-mac.yml`, Then solo tiene `workflow_dispatch` con una entrada `version` de forma `X.Y.Z`, publica en GitHub Releases del repo `blesalesteam-sudo/HermesBot`, y el bloque de firma y notarización está comentado sin valores.
15. **[Mac, tras fusionar]** Given la pull request fusionada, When Dani lanza el workflow con una versión, Then aparece el release `openbot-mac-v<versión>` con un solo `.dmg` universal y su `.sha256`; si el universal no se pudo construir, con un `.dmg` por arquitectura y dicho en la ficha.
16. **[Linux]** Given `node --test "openbot-mac/test/*.test.mjs"`, When se ejecuta, Then todo pasa, y la salida se guarda como evidencia.
17. **[Linux]** Given la web de OpenBot, When se usa como hasta ahora, Then entrar y hablar con el bot principal sigue igual, y `git diff` de la rama no toca `hermesbot-next/`, `web/` ni Railway.
18. **[Mac]** Given la app abierta con la sesión iniciada, When se compara con la web de OpenBot de Railway en el navegador, Then la interfaz, los usuarios y los datos son los mismos, y la ventana no muestra barra lateral de lugares, ni pide permisos ni registra atajos de teclado globales por su cuenta, ni ofrece funciones que la web no tiene.

## Verificación

Hecha el 2026-11-29 en Linux (Node 24.22.1, Electron 43.5.0), sobre la rama `openbot/fase1-mac`. Registro completo, con la salida de las pruebas, el plan de vuelta atrás y las capas no ejecutadas: `verifications/openbot-escritorio-mac-2026-11-29.md`.

**El `.dmg` no se puede generar en Linux** (necesita `hdiutil` de macOS) y no se ha generado. Lo que sí se hizo: construir Electron para Linux sin empaquetar (`construir.mjs --solo-dir`, código 0, sin `app-update.yml`) y arrancarlo bajo `xvfb` contra un servidor falso.

Suite: `node --test "openbot-mac/test/*.test.mjs"` → **71 pruebas, 71 pasan** (31 s). Sin `actionlint` instalado, una se salta; con `OPENBOT_SALTAR_HUMO=1`, se salta además la de humo.

| # | Criterio | Estado | Evidencia |
|---|---|---|---|
| 1 | [Linux] HEAD = `OMB_COMMIT` | Verificado | `descargar.mjs` → `83d18e3…`; `fetch.test.mjs` |
| 2 | [Linux] cuatro parches limpios | Verificado | `patches.test.mjs` (`--fuzz=0`, sin `.rej`/`.orig`/desfase; doble aplicación falla) |
| 3 | [Linux] identidad, sin `publish`/`protocols`/`milind-soni` | Verificado | `patched-tree.test.mjs` |
| 4 | [Linux] sin `startUpdater` ni `app-update.yml` | Verificado, con un límite | `patched-tree.test.mjs` y construcción `--dir`; no se espió el tráfico de red |
| 14 | [Linux] workflow solo manual, `X.Y.Z`, firma comentada | Verificado | `workflow.test.mjs` y `actionlint` 1.7.7 |
| 16 | [Linux] la suite pasa y se guarda la salida | Verificado | 71/71; salida en el registro |
| 17 | [Linux] la rama no toca `hermesbot-next/`, `web/` ni Railway | Verificado solo el diff (vacío) | no se ha usado la web de Railway |
| 5–13, 15, 18 | [Mac] | **No verificados** | necesitan el `.dmg` en un Mac |

## Lo que NO se puede verificar en Linux

Esto es todo lo que queda sin comprobar hasta tener un Mac (o el runner `macos-15`):

- Que se construya el `.dmg` (necesita `hdiutil` y las herramientas de macOS) y que el universal se pueda mezclar.
- Que el Dock y la barra de menús muestren OpenBot y el icono (`.icns`) con buena forma.
- Que la app abra en Apple silicon con la firma ad hoc y sin notarizar, y el camino exacto de «Abrir igualmente» en la versión de macOS de Dani y de Ezequiel.
- Que el aviso aparezca en el Centro de notificaciones y que el permiso de notificaciones y el de micrófono (TCC) se pidan como se espera.
- Que, cuando el servidor real de Railway responda `/.well-known/openmausbot/environment`, la validación lo acepte, y que la cookie de sesión dure lo que se supone (no se ha llamado a esa dirección).
- Que el menú y los diálogos nativos de la base salgan en español según el idioma del Mac (la base tiene su catálogo de textos; no se ha mirado cuáles quedan en inglés).
- Que el workflow corra en GitHub (solo se prueba su forma, no su ejecución).
- Qué diferencias de la base entre el commit fijado y la última `main` afectan a los parches al subir de versión.

## Puntos a clarificar

- **suposición tomada** — Dani ratificó el 2026-11-29 que la ventana abre el servidor de Railway, sin copia local, y que acepta el aviso de «desarrollador no identificado». *Base:* respuesta de Dani, ratificada en la constitución. *Riesgo:* ninguno conocido.
- **suposición tomada** — el parche `03` cabe en 150 líneas de `main.mjs`. *Base:* la base ya carga un entorno remoto activo (`win.loadURL(remote.origin)`) y tiene `desktopRemoteAccess`, así que el camino existe; lo que no se ha visto es si el arranque (`startServerPackaged`, CUA, nube) se puede saltar sin tocar muchas más líneas. *Riesgo:* si no cabe, aplica la salida de D2 (entrada propia mínima o la alternativa más barata) y vuelve a Dani.
- **suposición tomada** — el `.dmg` se puede construir sin `package:prepare` (sin `dist-native/*`), porque nada de eso se empaqueta ya. *Base:* se quitan las `extraResources` y `afterPack`, que son lo que exigía esos directorios. *Riesgo:* `electron-builder` o `main.mjs` pueden pedir `ui/` o `server/` al empaquetar; la primera tarea del plan es una construcción mínima para confirmarlo.
- **suposición tomada** — la sesión web dura entre arranques porque la cookie lleva `Max-Age` y la ventana usa la sesión persistente de Electron. *Base:* `serializeSessionCookie` de la base y el hecho de que `partition` no persistente solo se usa en los visores y paneles, no en la ventana principal. *Riesgo:* un parche mal hecho podría usar una sesión efímera; el test de humo lo vigila.
- **decisión diferida** — firmar y notarizar con la cuenta de Apple (queda comentado en el workflow, sin fecha). También un autoactualizador propio (apuntaría a nuestro repositorio) y la versión Windows/Linux.
- **decisión diferida** — cada cuánto se sube `OMB_COMMIT` y se regenera el `.dmg`. Mientras tanto, la app es un cliente fino y casi todo lo que se ve es del servidor.
- **área no formulable** — qué hace la ventana si el servidor se actualiza mientras está abierta (recarga, aviso, nada). Se nota que hará falta; hasta ver cómo responde el servidor real, no se cierra.
- **área no formulable** — avisos con la app cerrada del todo. No hay camino de Electron previsto; el caso lo cubren WhatsApp y Telegram. Si se quiere uno propio, es otra spec.
