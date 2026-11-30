---
type: spec
title: Spec — Ventana de OpenBot en el Mac
description: Contrato implementable de la app de Mac de OpenBot (carcasa Electron de OpenMausBot con parches propios, abre el servidor de Railway, .dmg sin firma por GitHub Actions).
tags: [sdd, spec]
timestamp: 2026-11-30T18:00:00Z
topic: sdd
slug: openbot-escritorio-mac
status: borrador
---

# Spec — Ventana de OpenBot en el Mac

> Slug: `openbot-escritorio-mac` · Status: las tres decisiones de diseño (carpeta `openbot-mac/`, `.dmg` universal, sin actualizador) están aprobadas por Dani el 2026-11-29, opción A, porque ya están así en el código · Created: 2026-11-29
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
- Se instala arrastrando un `.dmg` a Aplicaciones, sin firma de Apple en este ciclo, y lo construye y publica un workflow de GitHub Actions lanzado al empujar un tag (o a mano).
- Al abrirla entra directo al OpenBot de Railway (`https://hermesbot-next-production.up.railway.app`, ver D3), sin preguntar la dirección, con una pantalla de carga mientras tarda.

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
2. Abrir la app y que abra directamente el OpenBot de Railway, sin escribir ninguna dirección. Mientras carga ve una pantalla con el logo; si no hay conexión, un aviso con «Reintentar» y «Cambiar servidor…».
3. Entrar con su usuario y su contraseña en la pantalla del servidor, y usar el chat, los bots y los adjuntos como en la web.
4. Cerrar y volver a abrir la app sin tener que entrar otra vez mientras la sesión del servidor siga viva.
5. Cambiar la dirección más tarde desde el menú (`OpenBot > Cambiar servidor…`).
6. Hacer clic en un enlace externo y verlo abrirse en el navegador del sistema, no dentro de la ventana.
7. Recibir avisos del Centro de notificaciones del Mac mientras la app esté abierta (ver «Avisos»).

## Qué resultado obtiene

La referencia es la web de OpenBot que ya usan, no un dibujo nuevo.

- El Dock y la barra de menús dicen **OpenBot** y enseñan el logo de OpenBot (el de `hermesbot-next/overlay/scripts/logo/gen-openbot-logo.mjs`, variante `mac`; el mismo trazo que `OpenBotMark.tsx` y `/openbot-logo.svg`).
- La ventana no añade nada a la web: ni barra lateral de lugares (no aparece «Este Mac» ni otros servidores), ni atajo global de dictado, ni «abrir al iniciar sesión» en el menú. Lo único propio de la ventana es `OpenBot > Cambiar servidor…` (con la pantalla donde se escribe otra dirección), la pantalla de carga y el aviso de error.
- Al abrir, y hasta que el servidor contesta, se ve una pantalla local con el logo de OpenBot, el nombre «OpenBot», un indicador de carga y «Cargando OpenBot…», con el mismo fondo que la ventana de la web (claro `#fcfcfc`, oscuro `#121212`) para que no haya un parpadeo en blanco.
- Tras entrar, la lista de bots y el chat son los del servidor, los mismos que en la web.
- Lo que escribe uno lo ve el otro sin recargar, igual que en la web.
- Si el servidor no contesta (sin conexión, `did-fail-load`, un error 5xx o más de 25 s sin respuesta), se lee «No se puede conectar con OpenBot…» con «Reintentar» y «Cambiar servidor…», y no aparece un chat vacío hecho en el Mac.
- No existe `~/.openmausbot` ni se abre ningún puerto en el Mac por usar la app.

## Qué debe respetar

- La web sigue igual. Esta ventana no la sustituye ni cambia el servidor.
- Una sola suscripción, la del servidor; Hermes con OpenAI como motor de inicio (principios 4 y 5).
- No se reescribe la base: solo parches pequeños y archivos nuevos (principio 1). Subir de versión de OpenMausBot es cambiar `OMB_COMMIT` en `hermesbot-next/Dockerfile`; el script del Mac lee ese mismo valor, no hay dos.
- El nombre y la mascota de la base (`OpenMausBot`, `MausBot`) no se usan como marca de este producto. Se conservan `LICENSE` y `NOTICE` de la base dentro de la app (Apache-2.0).
- Todo texto nuevo que vea una persona, también los errores, va en español y en frases cortas (principio 7).
- Sin claves en el repositorio ni en el workflow en claro (principio 11). Sin firma de pago ni notarización (principio 12).
- Commits sin emoji y sin `Co-Authored-By` de una IA (principios 9 y 10). Rama y pull request (principio 8).

## Decisiones de diseño

Dani aprobó el 2026-11-29 la opción A de estas tres, porque ya están implementadas así: la carpeta `openbot-mac/` en la raíz (D1), un solo `.dmg` universal (`04-mac-dmg.patch`, D4) y sin actualizador (`02-sin-actualizador.patch`, `publish: null`).

### D1. Dónde vive el código: carpeta `openbot-mac/` en la raíz

Aprobada por Dani el 2026-11-29, opción A (`openbot-mac/` en la raíz, no `hermesbot-next/mac/`).

- `openbot-mac/scripts/` (descargar, parchear, construir), `openbot-mac/patches/` (parches sobre la carcasa), `openbot-mac/overlay/` (archivos nuevos: pantalla de inicio, textos en español, icono generado), `openbot-mac/test/`.
- **Por qué no dentro de `hermesbot-next/`:** `hermesbot-next/railway.json` tiene `watchPatterns: ["/hermesbot-next/**"]`. Cualquier archivo que se añada ahí redespliega el servidor de Railway aunque no cambie nada del servidor, y está prohibido tocar Railway. Una carpeta hermana evita ese riesgo sin coste.
- Lo que sí se comparte se lee, no se copia: `OMB_COMMIT` sale del Dockerfile, y el logo sale de `gen-openbot-logo.mjs`.

### D2. Cómo se reutiliza la carcasa: parches sobre el commit fijado

Qué hay en la carcasa (leído): `electron/` (≈ 3.100 líneas solo en `main.mjs`), `electron-builder.yml`, `package.json` con `"main": "electron/boot.mjs"`. Ya sabe abrir un servidor https remoto (`activeRemote(...)` → `win.loadURL(remote.origin)`), tiene `server-probe.mjs` y `server-address.mjs`, avisos nativos (`desktop-notifications.mjs`) y enlaces externos (`setWindowOpenHandler` → `shell.openExternal`, `will-navigate` bloqueado salvo servidores guardados).

Lo que arranca por defecto y no queremos: un servidor local en `127.0.0.1`, la nube de OpenMausBot (`ensureCloudAccount`), el control del ordenador (CUA), el motor de navegador, túneles, el actualizador, el dictado Swift.

Se aplican **siete parches** en `openbot-mac/patches/`, con `patch -p1 --batch --fuzz=0`, y archivos nuevos en `overlay/`:

| Parche | Qué hace |
|---|---|
| `01-identidad` | `package.json` (nombre, descripción, versión por defecto) y `electron-builder.yml`: `appId: com.openbot.mac`, `productName: OpenBot`, `artifactName: OpenBot-${version}-${arch}.${ext}`. Quita `protocols: openmausbot` (no ha de robar el esquema de la app de ellos) y los textos de permisos que no usamos; deja solo el del micrófono, en español. |
| `02-sin-actualizador` | Aprobada por Dani el 2026-11-29, opción A (quitarlo, no apuntarlo a nuestro repositorio). Quita `publish:` (queda `publish: null`; antes apuntaba a `milind-soni/OpenMausBot`) y por tanto `app-update.yml`; hace inocuos `startUpdater(...)` y el registro de sus IPC en `main.mjs`; retira `afterPack` y las `extraResources` de piezas que no empaquetamos. |
| `03-abrir-openbot` | En el arranque empaquetado no inicia servidor local, ni CUA, ni la nube, ni el escritorio gestionado; abre la dirección guardada o, si no hay, la de por defecto (como entorno remoto activo de la base), pasando por la pantalla de carga de `overlay/`; el fallo de carga lo atiende ese aviso y no el de la base. Añade `OpenBot > Cambiar servidor…`. |
| `04-mac-dmg` | `mac.target` solo `dmg`, `arch: universal`, sin `notarize` ni `hardenedRuntime`, con firma ad hoc (ver D4). |
| `05-arranque-rapido` | Arreglo de la versión 0.1.1 (la 0.1.0 se quedaba en blanco y pedía la contraseña del llavero). La ventana con la pantalla de carga se crea lo primero de `app.whenReady()`, sin esperar a nada; la app no usa `safeStorage` propio (se sustituye por un objeto que dice «no disponible» y falla al instante) y no espera al llavero para mostrar la ventana; las cookies las sigue cifrando Chromium con el llavero de macOS (el aviso «OpenBot Safe Storage» sale una vez); fuera del arranque lo que no hace falta para enseñar la web (credenciales, identidad del teléfono, companion, nube, ordenadores compartidos, sondeos de «casa» y de lugares); la caché por versión se limpia en paralelo y no frena nada. |
| `06-pantalla-de-carga-hasta-pintar` | Arreglo de la versión 0.1.2, junto con el parche 07 (con la 0.1.1 la ventana quedaba en blanco entre la pantalla de carga y la web). La pantalla de carga pasa a ser una capa (`WebContentsView`, en `overlay/electron/openbot-inicio.mjs`) por encima de la ventana principal, que carga la web remota por debajo; la capa se quita cuando la web tiene contenido visible, no cuando llega su HTML. Además: no se borra la caché HTTP al actualizar (`evictStartupCacheOnce` fuera), `two-places` no pregunta a nadie (`account: () => null`) y nada navega la ventana al servidor local (`activeOrigin()` y `navigateMainWindow` devuelven la dirección de OpenBot). |
| `07-reabrir-desde-el-dock` | Arreglo de la misma versión 0.1.2 que el parche 06 (con la 0.1.1, tras cerrar la ventana, abrir la app desde el Dock o Aplicaciones no sacaba ninguna ventana). Los dos salen juntos; el 06 no se publicó solo. Al reactivar (`activate`), con una segunda instancia o con un enlace, la base contaba **todas** las ventanas (también las ocultas auxiliares) y, si no había ninguna, abría la «casa» del servidor local (`showHome()`), que en OpenBot no existe. Ahora `openWindowForLink` y `activate` llaman a `openBotInicio.reabrir()` (`overlay/electron/openbot-inicio.mjs`): si la ventana principal está viva se muestra y se enfoca (aunque estuviera oculta o minimizada), y si no hay, se crea otra y se abre OpenBot con la capa de carga y la dirección guardada o por defecto. Las ventanas auxiliares ocultas ni impiden reabrir ni se enseñan. |

Regla de tamaño, para que siga siendo «parches pequeños»: entre los siete, **como mucho 150 líneas cambiadas en `electron/main.mjs`** (con el `05`: 73; con el `06`: 91; con el `07`: 97). Si el parche `03` no cabe en eso (la base está pensada para arrancar su servidor y puede estar entrelazada), se detiene la construcción, se anota en `decisions.md` y se vuelve a Dani con dos salidas: la entrada propia mínima (un `electron/openbot-main.mjs` nuevo que reutiliza `server-probe`, `server-address`, `desktop-notifications` y `window-state`, y `package.json#main` que apunta a él) o la alternativa más barata (Dock desde Safari). No se decide sola.

### D3. La dirección: por defecto, guardada, cambiable

- **Por defecto:** `https://hermesbot-next-production.up.railway.app`, en una sola constante, `URL_POR_DEFECTO` de `openbot-mac/overlay/electron/openbot-config.mjs`. Es lo único que hay que cambiar si Railway cambia de dominio. Origen: es el dominio público del servicio `hermesbot-next` del proyecto `hermesbot` de Railway (según los avisos de Railway en el correo de Dani). Comprobado el 2026-11-30 (dato de Dani): `GET /.well-known/openmausbot/environment` responde 200 con `label` «OpenBot» y `version` `0.1.181`. Esta spec revisa lo que decía antes («no hay dirección por defecto escrita en el código»): Dani pidió el 2026-11-30 que la app abra directamente el OpenBot de Railway.
- **Guardada gana:** si hay una dirección guardada (`openbot-servidor.json` en `~/Library/Application Support/OpenBot/`), se abre esa; si no, la de por defecto. La de por defecto no se guarda sola. Una guardada rota (no es un origen http o https) se ignora.
- **Sin preguntar:** al arrancar nunca sale la pantalla donde se escribe la dirección. Solo sale al elegir `OpenBot > Cambiar servidor…` o desde el aviso de error («Cambiar servidor…»).
- **Cambiar servidor…:** un campo con la dirección actual y el ejemplo `https://tu-openbot.up.railway.app`. Validar reutiliza `probeServer` y `parseServerInput` de la base (`server-probe.mjs`, `server-address.mjs`): sirven tal cual, porque `GET /.well-known/openmausbot/environment` es el descriptor que nuestro servidor conserva (`99z-entrar-y-perfiles.patch`). Una dirección buena se guarda y se abre; una mala deja el campo y dice qué pasa («no llega», «no es un OpenBot», «certificado»), sin guardar nada.
- **Pantalla de carga (`openbot-cargando.html`):** primero se carga esta página local en la ventana principal y, cuando está puesta, se pide la web; la ventana sigue enseñando la de carga hasta que el servidor contesta. Se eligió esto, y no `show: false` + `ready-to-show`, porque no deja la ventana sin pintar mientras se espera la red, y porque la ventana de la base ya lleva el `backgroundColor` de la web. Lleva el logo (`resources/app-icon.png`, el icono ya generado desde `gen-openbot-logo.mjs`), el nombre y un indicador, sin pedir nada a internet.
- **Error:** si el servidor no contesta, la misma página cambia a «No se puede conectar con OpenBot…» con dos botones. «Reintentar» vuelve a la pantalla de carga y pide la misma dirección; «Cambiar servidor…» abre la pantalla de la dirección. Los botones piden su acción navegando a `openbot-accion://…`, que `main` intercepta (no sale nada de la ventana). Se da por fallo: `did-fail-load` de la dirección que se abre, una respuesta 5xx, o 25 s sin respuesta. La dirección guardada no se borra.

### D4. Formato del `.dmg`: **universal**

Aprobada por Dani el 2026-11-29, opción A (un solo `.dmg` universal; el plan B por arquitectura solo si el universal no se puede construir).

- Decisión: **un solo `.dmg` universal** (`arm64` + `x64`), en `04-mac-dmg.patch`.
- Por qué la base no lo hace: su `electron-builder.yml` dice «dos archivos, no uno universal: la app es específica de la arquitectura». Esa razón son las piezas nativas por arquitectura (control del ordenador, motor de navegador, DuckDB, `cloudflared`, ayudante Swift). **Ninguna entra en nuestra ventana** (parche `02`), así que lo único que mezcla `electron-builder` es el propio Electron, que lo soporta de fábrica. Un archivo para dos personas con dos Mac distintos ahorra la pregunta «¿cuál bajo?». Coste: un `.dmg` mayor (Electron dos veces).
- Plan B ya decidido: si el `.dmg` universal no se puede construir en el runner, el workflow pasa a `arm64` y `x64` por separado con el mismo nombre más `-arm64` / `-x64`. No hace falta nueva aprobación, pero se anota.
- Firma ad hoc: los binarios arm64 sin ninguna firma pueden no abrirse en Apple silicon («está dañada») si se modifican tras empaquetar. La spec admite la firma **ad hoc** (`identity: "-"`, sin cuenta ni certificado) para que arranque. Eso no es firma de Apple ni notarización y no contradice el principio 12. Si el primer `.dmg` real no abre ni con ese paso, se anota como problema, no se oculta.

### D5. Release por GitHub Actions: `.github/workflows/release-mac.yml`

- Dos disparadores y ningún otro: `push` de tags `openbot-mac-v*` y `workflow_dispatch` (entrada `version` obligatoria). **Ningún** `push` de ramas, `pull_request` ni `schedule`. Con tag, la versión sale del nombre (`openbot-mac-vX.Y.Z` → `X.Y.Z`); a mano, de la entrada. En los dos casos tiene que ser `X.Y.Z` (se rechaza cualquier otra) y llega al script por variable de entorno, no pegada en él.
- Un trabajo previo en `ubuntu-24.04` ejecuta las pruebas de `openbot-mac/`; el de construcción corre en `macos-15` (la base usa ese runner para su Mac) y `needs` del primero.
- Construye con `electron-builder` y el número de la entrada (`-c.extraMetadata.version`), saca `OpenBot-<versión>-universal.dmg` y su `.sha256`, sube el `.dmg` (y su `.sha256`) como artifact del run (`actions/upload-artifact`, antes de publicar, para que quede aunque el release falle) y crea el release `openbot-mac-v<versión>` en el repositorio `blesalesteam-sudo/HermesBot` con `gh release create` (permiso `contents: write` en el trabajo que publica y `contents: read` por defecto, sin otros). Falla si ya existe el release. Falla también si ya existe el tag, salvo cuando el disparo es el propio push del tag (lo acaba de crear quien lo empuja); en ese caso el release se apoya en ese tag.
- La ficha del release está en español: cómo instalar y cómo abrir un programa sin firma en macOS 15 o posterior (clic derecho > Abrir, o Ajustes del Sistema > Privacidad y seguridad > «Abrir igualmente»; en macOS 15 o posterior el clic derecho puede no bastar, según la documentación de Apple, sin comprobar aquí) y la línea de Terminal `xattr -dr com.apple.quarantine /Applications/OpenBot.app` como último recurso.
- Un bloque **comentado** deja los pasos de firma y notarización (`CSC_LINK`, `CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` como secretos de GitHub y `notarize: true`). Sin valores.
- Por qué el tag: GitHub solo deja lanzar a mano (`workflow_dispatch`) un workflow que ya está en la rama por defecto, y esa rama no se toca. Un evento `push` de tag usa el workflow del commit etiquetado, así que el `.dmg` compartible sale de la rama `openbot/fase1-mac` empujando `openbot-mac-vX.Y.Z`, sin fusionar. Las dos formas dejan el `.dmg` en el Release y como artifact.

### D6. Avisos

- Hecho leído en la carcasa: la página, cuando corre en la ventana de la app, usa `window.ogb.desktopNotifications.show(...)` (permitido también para páginas remotas por `REMOTE_SAFE` en `preload.cjs`), y `main` lo muestra con `Notification` de Electron en el Centro de notificaciones, con el icono del bot, y al hacer clic abre esa conversación (`desktop-notifications.mjs`, `src/lib/notify.ts`).
- Por tanto: **con la app abierta (ventana visible, en segundo plano o cerrada pero con la app viva en el Dock) los avisos nativos del Mac están previstos por la base.**
- **No hay aviso con la app cerrada del todo.** El Web Push de `openbot-sw.js` (el del iPhone) necesita un servicio de empuje del navegador que Electron no trae; no se ha probado aquí y no se promete. Para ese caso siguen los avisos por WhatsApp o Telegram ya decididos (`openbot-avisos.md`).

## Cómo lo demuestra

Por orden de dónde se puede comprobar:

**En Linux (sin Mac), automático, en el CI y a mano:**

1. `node --test "openbot-mac/test/*.test.mjs"` pasa (detalle en «Tests»). Ojo: en Node 24 `node --test <carpeta>` no recorre la carpeta, la toma como un archivo y falla; hay que pasar el patrón de archivos entre comillas, como hace el workflow y `npm test` en `openbot-mac/`.
2. Los siete parches se aplican **limpios** sobre el commit fijado (`--fuzz=0`, sin `.rej` ni `.orig`), y el árbol parcheado cumple las aserciones de la tabla de criterios.
3. Una prueba de humo con Electron bajo `xvfb` contra un servidor falso con el descriptor de OpenBot: pantalla de carga antes de la web, dirección guardada, cookie persistente tras reiniciar, enlace externo desviado, y error con «Reintentar» si el servidor está caído.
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
| `carga.test.mjs` | La URL por defecto (constante única), la guardada gana a la de por defecto, una guardada rota se ignora, la pantalla de carga existe con logo, nombre, indicador y fondo de la web, el error ofrece «Reintentar» y «Cambiar servidor…», y el arranque no abre la pantalla de la dirección. |
| `start-url.test.mjs` | La validación de dirección con un `fetch` falso: https válido y con descriptor → guardada; `http://` público → rechazada; respuesta sin `environmentId` → «no es un OpenBot»; caída → «no llega»; todos los mensajes en español. Reutiliza `probeServer` de la base, sin copiarlo. |
| `icon.test.mjs` | El icono generado desde `gen-openbot-logo.mjs` es PNG de 1024×1024 y no es el de la base (`build/icon.icns` de OpenMausBot). |
| `workflow.test.mjs` | `release-mac.yml`: solo `push` de tags `openbot-mac-v*` y `workflow_dispatch` con `version`; la versión sale del tag o de la entrada (se ejecuta el trozo de shell con tags buenos y malos); el tag ya existente no hace fallar el disparo por tag; sube el artifact y crea el release; `contents: write` y nada más; runner `macos-15`; patrón `X.Y.Z`; el bloque de firma está comentado y sin valores; la ficha dice los pasos de macOS en español. Pasa `actionlint` si está instalado en el CI. |
| `base-tests.test.mjs` | En el árbol parcheado, pasan los tests de la propia base de lo que reutilizamos: `server-probe`, `server-address`, `saved-server`, `desktop-notifications` y `main-navigation` (`node --test` sobre sus `*.node-test.mjs`). |
| `arranque.test.mjs` | Estática sobre el `main.mjs` parcheado: `openBotInicio.start()` es lo primero de `whenReady` (ningún `await`, ni `bootHeadStart`, ni credenciales, ni `safeStorage` antes); lo pesado va después o ya no está; `safeStorage` de Electron no se importa y el sustituto falla al instante; sin `use-mock-keychain`; sin sondeos al servidor. |
| `reabrir.test.mjs` | Estática sobre el `main.mjs` parcheado: `activate` y `revealForLink`/`openWindowForLink` llaman a `openBotInicio.reabrir()`, ni `activate` ni `openWindowForLink` llaman a `showHome()` ni cuentan `appWindows()`, `createOpenBotInicio` recibe `crear`; y sobre `openbot-inicio.mjs`: `reabrir()` muestra y enfoca la principal viva, y si no hay crea otra y llama a `navegar`. |
| `alcance.test.mjs` | El parche `03` no deja entrar funciones que la web no tiene: sin barra lateral de lugares, sin atajo global de dictado, sin «abrir al iniciar sesión» y un solo elemento nuevo de menú, `Cambiar servidor…`. |
| `smoke.test.mjs` | Con `xvfb-run` y el Electron de la base: sin dirección guardada abre la de por defecto (un servidor falso lento, fijado con `OPENBOT_URL_POR_DEFECTO`, solo para pruebas) y se ve la pantalla de carga, con píxeles que no son el fondo, antes de la web; con un servidor falso en `http://127.0.0.1:<puerto>` abre su página; la cookie `Max-Age` que ese servidor pone sigue ahí tras cerrar y volver a abrir con la misma carpeta de datos; un `window.open` a un dominio externo llama a `shell.openExternal` y no abre ventana; no se crea `~/.openmausbot` ni se escucha ningún puerto de la app. El hook de prueba (`fixtures/hook-humo.cjs`, cargado con `-r`) sustituye `shell.openExternal` y cuenta ventanas; habla por stdout, sin abrir puerto de depuración. Con la dirección guardada caída sale «No se puede conectar con OpenBot» con «Reintentar» (que vuelve a la carga) y «Cambiar servidor…» (que abre su pantalla), sin borrar la dirección, y la guardada manda sobre la de por defecto. Se puede saltar (ver arriba). Además, con `isPackaged` simulado y el llavero «esperando» o «denegado», un servidor que tarda 5 s: la pantalla de carga sale en menos de 2 s, no hay ninguna llamada al llavero y el servidor solo recibe `/`. Con `fixtures/hook-mac.cjs` (macOS simulado: `app.quit()` bloqueado salvo «salir»; `cerrar`, `activar`, `estado`, `aux`, `ocultar`, `minimizar` por stdin): cerrar y activar, con y sin ventana auxiliar oculta; ventana oculta o minimizada; segunda instancia; Cmd+Q y volver a abrir. |

## Comportamiento

- Camino normal: icono → pantalla de carga → entrada con usuario y contraseña → el mismo chat que la web.
- Bordes: dos personas a la vez; volver a abrir y seguir dentro mientras la sesión viva; cambiar la dirección con una sesión abierta (la sesión de la dirección vieja no se manda a la nueva); cerrar la ventana no cierra la app (se comporta como una app de Mac); una sola instancia a la vez.
- Errores: servidor caído o sin conexión → «No se puede conectar con OpenBot…» con «Reintentar» y «Cambiar servidor…»; dirección mala al cambiarla → aviso en español; contraseña mala → la rechaza el servidor y la ventana no la guarda ni la muestra; descriptor ajeno → «no es un OpenBot».
- La sesión es la del servidor (cookie con caducidad que fija el servidor, `Max-Age` en `serializeSessionCookie`). La ventana usa la sesión por defecto de Electron, que guarda cookies en disco. No guarda contraseñas.

## Criterios de aceptación

Cada uno es sí o no. `[Linux]` se comprueba en la máquina de desarrollo o el CI; `[Mac]` solo con el `.dmg` real.

1. **[Linux]** Given el commit fijado, When se descarga con el script, Then el `HEAD` es el `OMB_COMMIT` de `hermesbot-next/Dockerfile`.
2. **[Linux]** Given el árbol limpio de ese commit, When se aplican los siete parches en orden con `--fuzz=0`, Then salen con código 0, sin `.rej` ni `.orig`.
3. **[Linux]** Given el árbol parcheado, When se lee `electron-builder.yml`, Then `appId` es `com.openbot.mac`, `productName` es `OpenBot`, no existen `publish` ni `protocols`, y el texto `milind-soni` no aparece.
4. **[Linux]** Given el árbol parcheado, When se arranca, Then no se llama a `startUpdater` ni a ninguna descarga de actualización, y la configuración no genera `app-update.yml`.
5. **[Mac]** Given el `.dmg` instalado en Aplicaciones, When se abre, Then el Dock y la barra de menús dicen OpenBot con el logo de OpenBot, y no hay nada de «OpenMausBot» en el nombre de la app ni en `Acerca de`.
6. **[Mac]** Given una primera apertura sin dirección guardada, When se abre la app, Then abre directamente `https://hermesbot-next-production.up.railway.app` (pantalla de entrada del servidor) sin preguntar ninguna dirección, y lo mismo al cerrar y volver a abrir.
7. **[Mac]** Given Dani con su usuario, When entra, cierra la app con ⌘Q y la abre otra vez dentro de la duración de la sesión del servidor, Then sigue dentro sin volver a escribir la contraseña. Lo mismo con Ezequiel en su Mac, con su usuario.
8. **[Mac]** Given Dani y Ezequiel con su usuario cada uno, When uno escribe, Then el otro ve esa frase en su ventana o en la web sin recargar.
9. **[Mac]** Given un enlace `https` a otra web dentro de un mensaje, When se hace clic, Then se abre en el navegador del sistema y la ventana de OpenBot no se mueve.
10. **[Mac]** Given la dirección que se abre sin contestar (Wi‑Fi apagado o dirección imposible), When se abre la app, Then se lee «No se puede conectar con OpenBot…» en español con «Reintentar» y «Cambiar servidor…», y no se guarda ningún chat nuevo solo en ese Mac.
11. **[Mac]** Given la app abierta con la ventana en segundo plano y un bot que termina, When llega el aviso, Then sale en el Centro de notificaciones con el nombre del bot y, al pulsarlo, abre esa conversación. Given la app cerrada del todo, Then **no** se exige aviso (ver D6).
12. **[Mac]** Given el menú, When se elige `OpenBot > Cambiar servidor…`, Then se puede escribir otra dirección, pasa por la validación y, una vez guardada, manda sobre la de por defecto al reabrir.
13. **[Mac]** Given la primera apertura del `.dmg` sin firma de Apple, When macOS avisa de desarrollador no identificado, Then la ficha del release permite abrirla con pasos del propio sistema, sin cuenta de pago de Apple.
14. **[Linux]** Given el repositorio, When se ve `.github/workflows/release-mac.yml`, Then solo tiene los disparadores `push` de tags `openbot-mac-v*` y `workflow_dispatch` con una entrada `version`, la versión (del tag o de la entrada) es `X.Y.Z`, un tag ya existente no hace fallar el disparo por tag, sube el `.dmg` como artifact del run, publica en GitHub Releases del repo `blesalesteam-sudo/HermesBot`, y el bloque de firma y notarización está comentado sin valores.
15. **[Mac, al empujar el tag]** Given la rama `openbot/fase1-mac` en GitHub, When Dani empuja el tag `openbot-mac-v<versión>`, o lanza el workflow con una versión una vez fusionado, Then aparece el release `openbot-mac-v<versión>` con un solo `.dmg` universal y su `.sha256` (y el mismo `.dmg` como artifact del run); si el universal no se pudo construir, con un `.dmg` por arquitectura y dicho en la ficha.
16. **[Linux]** Given `node --test "openbot-mac/test/*.test.mjs"`, When se ejecuta, Then todo pasa, y la salida se guarda como evidencia.
17. **[Linux]** Given la web de OpenBot, When se usa como hasta ahora, Then entrar y hablar con el bot principal sigue igual, y `git diff` de la rama no toca `hermesbot-next/`, `web/` ni Railway.
18. **[Mac]** Given la app abierta con la sesión iniciada, When se compara con la web de OpenBot de Railway en el navegador, Then la interfaz, los usuarios y los datos son los mismos, y la ventana no muestra barra lateral de lugares, ni pide permisos ni registra atajos de teclado globales por su cuenta, ni ofrece funciones que la web no tiene.
19. **[Linux]** Given el árbol parcheado y sin dirección guardada, When se arranca la app, Then abre `URL_POR_DEFECTO` sin abrir la pantalla de la dirección; y Given una dirección guardada, Then abre la guardada y no la de por defecto.
20. **[Linux]** Given un servidor que tarda en contestar, When se arranca la app, Then se ve la pantalla de carga (logo, nombre, indicador, «Cargando OpenBot…», con el fondo de la web) antes de la web; y Given un servidor caído, Then se ve «No se puede conectar con OpenBot…» con «Reintentar» y «Cambiar servidor…», «Reintentar» vuelve a la carga y «Cambiar servidor…» abre la pantalla de la dirección.
21. **[Mac]** Given el `.dmg` instalado y el servidor de Railway encendido, When se abre la app, Then no hay un parpadeo en blanco: se ve la pantalla de carga y después la web.
22. **[Linux]** Given la app empaquetada (simulada) y un servidor que tarda 5 s en contestar, When se arranca, Then la ventana y `openbot-cargando.html` salen en menos de 2 s desde el arranque y se quedan puestas hasta que la web contesta; y en `main.mjs` parcheado `openBotInicio.start()` va antes de cualquier `await`, de `bootHeadStart` y de las credenciales.
23. **[Linux]** Given el arranque, When corre, Then ningún código llama a `safeStorage` de Electron (no se importa; lo sustituye un objeto sin llavero) ni se lee ni se escribe `credentials` en el arranque; la app no usa `safeStorage` propio y no espera al llavero para mostrar la ventana. Chromium puede pedir el llavero para las cookies (no se pasa `--use-mock-keychain`).
24. **[Linux]** Given `safeStorage` esperando una contraseña que nunca llega, o denegado, When se arranca, Then la app abre igual, la pantalla de carga sale en menos de 2 s y no se registra ni una llamada al llavero; y todo lo que pida el llavero falla al instante, sin esperas ni reintentos.
25. **[Linux]** Given la web abierta, When pasan 30 s, Then el servidor solo ha recibido la petición de la web (`/`): la app no sondea `/api/auth/session` ni el descriptor por su cuenta.
26. **[Mac]** Given el `.dmg` 0.1.1 instalado, When se abre por primera vez y las siguientes, Then la pantalla de carga aparece al instante y después la web, sin esperar al llavero; si Chromium pide «OpenBot Safe Storage» por las cookies, sale una vez y con «Permitir siempre» no vuelve; si se deniega, la app abre igual y puede pedir entrar de nuevo.
27. **[Linux]** Given la app empaquetada (simulada) y un servidor cuyo HTML es solo `<div id="root"></div>` con un JS que tarda 3 s en pintar, When se arranca, Then la pantalla de carga se ve durante todo ese tiempo y no hay ni un fotograma en blanco entre ella y la web (captura de pantalla cada ~100 ms), y la capa se quita al pintar la web, no al llegar el HTML; con un 503 la capa pasa a «No se puede conectar con OpenBot» y se queda.
28. **[Linux]** Given una actualización de la app (versión distinta a la última ejecutada), When arranca, Then no se borra la caché HTTP (`evictStartupCacheOnce` no se llama).
29. **[Linux]** Given la app abierta y `activeId` en `local`, When pasan 70 s, Then nada pregunta al servidor local (`two-places` sin cuenta) y ninguna ruta navega la ventana principal a `127.0.0.1` (`activeOrigin()` y `navigateMainWindow` devuelven la dirección de OpenBot).
30. **[Mac]** Given el `.dmg` 0.1.2 instalado, When se abre (primera vez, con caché vacía, y después de actualizar), Then la pantalla de carga se queda hasta que se ve la web, sin ventana en blanco.
31. **[Linux]** Given la app empaquetada (simulada como macOS: cerrar la última ventana no sale de la app y `activate` por orden) y un servidor lento, When se cierra la ventana principal y se reactiva (Dock o Aplicaciones), o se abre una segunda instancia con la misma carpeta de datos, también con una ventana auxiliar oculta viva, Then hay exactamente una ventana principal visible, se ve la capa de carga (con píxeles) y después la web, y la auxiliar sigue oculta; si la principal estaba oculta o minimizada se muestra la misma sin crear otra; y tras Cmd+Q y volver a abrir sale la ventana con la capa y luego la web. En `main.mjs` parcheado `activate` y `second-instance` (vía `revealForLink`) pasan por `openBotInicio.reabrir()` y no por `showHome()`.
32. **[Mac]** Given el `.dmg` 0.1.2 instalado, When se cierra la ventana (botón rojo o Cmd+W) y se abre OpenBot desde el Dock o Aplicaciones, y también tras Cmd+Q, Then sale la ventana con la pantalla de carga y después la web.

## Verificación

Hecha el 2026-11-29 en Linux y repetida el 2026-11-30 tras los cambios de URL por defecto, pantalla de carga y release por tag, en Linux (Node 24.22.1, Electron 43.5.0), sobre la rama `openbot/fase1-mac`. Registro completo, con la salida de las pruebas, el plan de vuelta atrás y las capas no ejecutadas: `verifications/openbot-escritorio-mac-2026-11-29.md` (primera ronda) y `verifications/openbot-escritorio-mac-2026-11-30.md` (URL por defecto, carga y tag).

**El `.dmg` no se puede generar en Linux** (necesita `hdiutil` de macOS) y no se ha generado. Lo que sí se hizo: construir Electron para Linux sin empaquetar (`construir.mjs --solo-dir`, código 0, sin `app-update.yml`) y arrancarlo bajo `xvfb` contra un servidor falso.

Suite del 2026-11-30, tras el parche `06`: **102 pruebas, 102 pasan, 0 saltadas** en 58 s; `spec gate` 5/5 y `doctor` sano. Tras el parche `05` (0.1.1): **97 pruebas, 97 pasan, 0 saltadas** (con `actionlint`) en 48 s; `spec gate` 5/5 y `doctor` sano. Antes de eso: `node --test "openbot-mac/test/*.test.mjs"` → **90 pruebas, 89 pasan, 1 saltada** (`actionlint`, que no está instalado) en 34 s. En la primera ronda (2026-11-29) eran 71 de 71. Sin `actionlint` instalado, una se salta; con `OPENBOT_SALTAR_HUMO=1`, se salta además la de humo.

| # | Criterio | Estado | Evidencia |
|---|---|---|---|
| 1 | [Linux] HEAD = `OMB_COMMIT` | Verificado | `descargar.mjs` → `83d18e3…`; `fetch.test.mjs` |
| 2 | [Linux] siete parches limpios | Verificado | `patches.test.mjs` (`--fuzz=0`, sin `.rej`/`.orig`/desfase; doble aplicación falla) |
| 3 | [Linux] identidad, sin `publish`/`protocols`/`milind-soni` | Verificado | `patched-tree.test.mjs` |
| 4 | [Linux] sin `startUpdater` ni `app-update.yml` | Verificado, con un límite | `patched-tree.test.mjs` y construcción `--dir`; no se espió el tráfico de red |
| 14 | [Linux] workflow por tag o a mano, `X.Y.Z` del tag o de la entrada, artifact, firma comentada | Verificado la forma (sin `actionlint` en esta ronda); no se ha ejecutado en GitHub | `workflow.test.mjs`, que ejecuta el trozo de shell de la versión |
| 16 | [Linux] la suite pasa y se guarda la salida | Verificado | 97 pasan, 0 saltadas (2026-11-30, 0.1.1); antes 89 pasan, 1 saltada; registro del 2026-11-30 |
| 19 | [Linux] abre la de por defecto; la guardada manda | Verificado | `carga.test.mjs` y `smoke.test.mjs` |
| 20 | [Linux] pantalla de carga antes de la web; error con «Reintentar» y «Cambiar servidor…» | Verificado bajo `xvfb` | `smoke.test.mjs` |
| 22–25 | [Linux] pantalla de carga al instante, sin `safeStorage` propio, sin sondeos | Verificado (empaquetado simulado en el hook; la 0.1.0 no abría ventana con el llavero esperando) | `arranque.test.mjs`, `smoke.test.mjs`; registro `openbot-escritorio-mac-2026-11-30-arranque.md` |
| 27–29 | [Linux] sin blanco entre la carga y la web; caché intacta; nada al servidor local | Verificado bajo `xvfb` (0 fotogramas en blanco; antes 3 de ~105) | 27: `smoke.test.mjs` (humo con captura de pantalla); 28–29: `carga.test.mjs` (sobre el código del árbol parcheado; no se esperaron 70 s); registro `openbot-escritorio-mac-2026-11-30-blanco.md` |
| 17 | [Linux] la rama no toca `hermesbot-next/`, `web/` ni Railway | Verificado solo el diff (vacío) | no se ha usado la web de Railway |
| 31 | [Linux] reabrir desde el Dock (simulado) tras cerrar; segunda instancia; Cmd+Q | Verificado bajo `xvfb` con macOS simulado (`fixtures/hook-mac.cjs`); sin el parche `07` fallan los casos con auxiliar oculta, ventana oculta y segunda instancia | `smoke.test.mjs` (4 pruebas «reabrir») y `reabrir.test.mjs` (estática) |
| 5–13, 15, 18, 21, 26, 30, 32 | [Mac] | **No verificados** | necesitan el `.dmg` en un Mac |

## Lo que NO se puede verificar en Linux

Esto es todo lo que queda sin comprobar hasta tener un Mac (o el runner `macos-15`):

- Que se construya el `.dmg` (necesita `hdiutil` y las herramientas de macOS) y que el universal se pueda mezclar.
- Que el Dock y la barra de menús muestren OpenBot y el icono (`.icns`) con buena forma.
- Que la app abra en Apple silicon con la firma ad hoc y sin notarizar, y el camino exacto de «Abrir igualmente» en la versión de macOS de Dani y de Ezequiel.
- Que el aviso aparezca en el Centro de notificaciones y que el permiso de notificaciones y el de micrófono (TCC) se pidan como se espera.
- Que, cuando el servidor real de Railway responda `/.well-known/openmausbot/environment`, la validación lo acepte, y que la cookie de sesión dure lo que se supone (el 2026-11-30 Dani comprobó que responde 200 con `label` «OpenBot» y `version` `0.1.181`; esta máquina no ha llamado a esa dirección).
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
