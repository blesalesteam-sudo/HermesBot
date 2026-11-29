# Investigación, fase 0

Fecha de la lectura: 2026-11-29. La escribió un agente a partir del código de este repositorio y de páginas públicas. No se ha construido ninguna app, no se ha fusionado nada, no se ha creado ningún tag y no se ha tocado Railway. Esta máquina es Linux: no hay un Mac ni un iPhone donde abrir la ventana.

La app de verdad es `hermesbot-next/`. La carpeta `web/` es la beta antigua. No se ha usado como base.

## La respuesta en una frase

OpenMausBot **sí trae app de Mac**: es Electron (una ventana de escritorio), no Tauri y no una app escrita en Swift. **No trae, en el código público de hoy, una app de iPhone que podamos retocar.** La de la App Store existe, es de sus autores, y el código se quitó del repositorio el 6 de octubre de 2026.

## a) La app de Mac

### Qué es, en la versión fijada y en la última

La versión fijada en `hermesbot-next/Dockerfile` (`OMB_COMMIT`) es:

- Commit [`83d18e3af95960a9791aacd662c0d6e38a929934`](https://github.com/milind-soni/OpenMausBot/commit/83d18e3af95960a9791aacd662c0d6e38a929934)
- Fecha: 2026-11-26
- Autor del commit: Milind Soni
- Mensaje: «Bot link: every bot's roster lists the person's bots in both places…» (pull request #7660 de OpenMausBot)
- Versión que declara su `package.json`: `0.1.181`

La última de la rama `main`, leída el mismo día:

- Commit [`8eb147a79282c8282f10f4a7f33fc50c7ecae7dc`](https://github.com/milind-soni/OpenMausBot/commit/8eb147a79282c8282f10f4a7f33fc50c7ecae7dc)
- Fecha: 2026-11-29
- Mensaje: «Merge pull request #7983»
- Versión que declara su `package.json`: `0.1.187`

En las dos hay carpeta `electron/` y archivo `electron-builder.yml`. En las dos, `package.json` dice `"main": "electron/boot.mjs"`. No hay carpeta `src-tauri` (la dirección del API de GitHub respondió 404 en el commit fijado). El Swift que aparece es un ayudante de dictado dentro de la ventana de Mac (`electron/resources/speech-helper.swift`, empaquetado como «OpenMausBot Speech.app»). No es la app entera.

Entre la fijada y la última, el encargo de construir el Mac sigue igual: `pnpm package:mac`. Lo que sí cambió, y se ha visto en los dos `package.json`, es el número de versión (0.1.181 → 0.1.187) y la versión de Electron que piden (`^43.5.0` → `^43.8.13`). No se ha leído el diff completo de esos seis días.

### Cómo se construye y cómo se reparte

En el `package.json` del commit fijado, y también en el de la última:

- `pnpm package:mac` prepara la app, construye el ayudante de voz y el control del ordenador, y llama a electron-builder para el Mac, sin publicar.
- El README de ese mismo commit dice que ese comando hace un DMG y un ZIP, y que **hace falta un Mac con Swift y las herramientas de Xcode**.
- `electron-builder.yml` (commit fijado) pide dos archivos por arquitectura, no uno universal: DMG y ZIP para Apple silicon (`arm64`) y para Intel (`x64`). El icono es `build/icon.icns`. El identificador es `com.openmausbot.app`.
- Ese mismo archivo deja `notarize: false` y un comentario: la notarización se hace a mano después de construir. El README del mismo commit dice que el DMG que publican **sí va firmado y notarizado**. No se ha descargado un DMG para comprobar la firma. Las dos frases pueden ser ciertas a la vez (el archivo de empaquetar no notariza; el que publican, sí). No se ha abierto el workflow `release.yml` línea a línea para citar el paso de la firma.
- Se reparte en las [releases de GitHub](https://github.com/milind-soni/OpenMausBot/releases/latest). El README enlaza `OpenMausBot.dmg` (Apple silicon) y `OpenMausBot-intel.dmg` (Intel).
- Las actualizaciones automáticas leen esas releases públicas (`publish.provider: github`, `owner: milind-soni`, `repo: OpenMausBot` en `electron-builder.yml`).

Nuestro Dockerfile **no construye esa ventana**. Pone `ELECTRON_SKIP_BINARY_DOWNLOAD=1`, instala solo la app de servidor para Linux x64, aplica `patches/` y copia `overlay/`. Railway recibe la web, no un DMG.

### ¿Se puede reutilizar, apuntando a Railway, con nuestros parches y nuestro logo, sin reescribir la base?

La ventana, por defecto, arranca un servidor en el propio Mac (`http://127.0.0.1`) y guarda los datos en `~/.openmausbot`. Los motores que el README nombra ahí son los programas locales `claude`, `codex` y `grok`, no Hermes. Hermes, en OpenBot, vive en el servidor de Railway (lo dice `hermesbot-next/README.md`).

Además, la misma ventana **ya sabe abrir un servidor remoto**. En `electron/main.mjs` del commit fijado, si hay un servidor remoto activo, la ventana carga su dirección (`win.loadURL(remote.origin)`). La misma línea sigue en el `main.mjs` del commit de la última versión. Para aceptar la dirección, `electron/server-probe.mjs` pide que `GET /.well-known/openmausbot/environment` responda bien y traiga un `environmentId`. `electron/server-address.mjs` permite https en cualquier sitio y rechaza un http público. Nuestro parche `patches/99z-entrar-y-perfiles.patch` **no quita** esa dirección: sigue respondiendo con el descriptor, y con el aviso de que la entrada por contraseña aparece cuando ya hay una cuenta.

Eso no se ha probado contra el servidor de Railway. No se ha llamado a esa dirección en vivo.

Lo que sí se sigue de los archivos:

| Qué | El DMG que publican ellos | Construir nosotros la misma carcasa |
|---|---|---|
| La pantalla de dentro | Sería la nuestra solo si la ventana carga nuestra dirección. No probado en vivo. | También, y además podemos dejar nuestra dirección como la de inicio. |
| El nombre y el icono del Dock | Los suyos (`OpenMausBot`, `build/icon.icns`). Una app firmada no se retoca sin romper la firma. | Los nuestros, con un parche pequeño del icono y del nombre. El logo de la página ya lo pone `overlay/`. |
| Las actualizaciones | Salen de su GitHub. Un día pueden cambiar la carcasa solas. | Hay que apuntarlas a otro sitio, o apagarlas. Si se deja su identificador `com.openmausbot.app` y su `publish`, el actualizador puede traer la suya. Eso está en el archivo de empaquetar; no se ha visto ocurrir. |
| Nuestros parches y Hermes | Llegan si la ventana muestra el servidor, porque los parches ya están en Railway. El Hermes del Mac (`~/.hermes`) no es el de Railway. | Igual, si la ventana muestra el servidor y no un segundo cerebro en el Mac. |
| Reescribir la base | No hace falta para cargar una dirección. | Tampoco: es el mismo `pnpm package:mac`, después de los parches que ya aplicamos al construir. Hace falta un Mac. Aquí no se ha lanzado. |

Conclusión de este apartado: **sí se puede reutilizar la carcasa, sin reescribir el chat.** No se puede reutilizar el DMG publicado como si fuera OpenBot: el nombre, el icono del Dock y las actualizaciones son los de ellos. Nuestro Dockerfile tampoco saca ese DMG.

## b) El iPhone

### No hay app de iPhone en el código que usamos

En el commit fijado y en la última `main`, GitHub responde 404 a la carpeta `ios/`. Tampoco está `android/`.

El pull request [milind-soni/OpenMausBot#2382](https://github.com/milind-soni/OpenMausBot/pull/2382), cerrado el 2026-10-06, se titula «Cleanup» y su texto dice que quita `ios/`, `android/` y sus trabajos de construcción. El commit fijado es del 2026-11-26, después de eso.

Sigue existiendo una app en la tienda, leída el 2026-11-29:

- [MausBot: Private AI Agents](https://apps.apple.com/us/app/mausbot-private-ai-agents/id6803387923), ficha de Estados Unidos
- Vendedor: Supamaus Software Private Limited
- La ficha enseña la versión 2.0.0 con fecha 21 de noviembre, y dice que pide iOS 18.0 o posterior
- El texto de la ficha: los bots corren en el ordenador de la persona, o en «MausBot Cloud» si entra con el correo de ese plan. Se empareja con el ordenador. No es nuestra pantalla de OpenBot ni nuestro usuario y contraseña.

El issue [#3858](https://github.com/milind-soni/OpenMausBot/issues/3858) pregunta si el código del iPhone sigue siendo abierto. El comentario del 2026-11-22 en el issue [#6957](https://github.com/milind-soni/OpenMausBot/issues/6957) dice que el arreglo de un enlace no se puede hacer con un pull request porque el código del iPhone y de Android se quitó en esa limpieza. No se ha instalado la app de la tienda. No se puede parchear: el código no está en el commit fijado ni en la última `main`.

La documentación de la web del teléfono, en el commit fijado, es [docs/phone-web-app.md](https://github.com/milind-soni/OpenMausBot/blob/83d18e3af95960a9791aacd662c0d6e38a929934/docs/phone-web-app.md). Dice que se añade a la pantalla de inicio, y que **esa web no añade chat sin conexión, avisos push ni control nativo del teléfono**. OpenBot sí añade avisos push: es un parche nuestro, no de esa documentación.

El `companion/` del commit fijado no es una app de iPhone. Su README dice que es un proceso al lado del servidor, que el teléfono habla con él, y que si el teléfono pide la página `/` recibe un 404. No sirve la pantalla.

### Qué le falta de verdad a la PWA de OpenBot en el iPhone

Se ha leído el overlay y los parches. No se ha abierto un iPhone.

| Qué se pide | Qué hay en nuestro código | Qué no se ha visto |
|---|---|---|
| Avisos con la app cerrada | Sí, como avisos web. `overlay/public/openbot-sw.js` enseña el aviso, la insignia y abre la conversación al tocarlo. `overlay/src/components/openbot/openbot-push.ts` distingue el iPhone: si no está en la pantalla de inicio, pide añadirla antes de activar. `OpenbotAvisos.tsx` escribe los tres pasos (Compartir → Añadir a pantalla de inicio → abrir desde el icono). El commit `51bc820` de este repositorio quitó una cabecera que Apple rechazaba (`BadWebPushTopic`). El trabajador dice en un comentario que no guarda páginas: solo avisa. | No se ha recibido un aviso en un iPhone real en esta fase. |
| Compartir | En `overlay/` y en `patches/` no hay `navigator.share` ni un destino de compartir (`share_target`). | El botón de adjuntar del chat está en la base, que no vive en este repositorio (se descarga al construir). No se puede afirmar, desde aquí, si esa base tiene un «compartir» que nuestros parches no tocan. |
| Cámara | En el overlay y los parches no hay cámara (`getUserMedia` de vídeo, ni `capture`). La foto de perfil (`OpenbotProfile.tsx`) es un selector de archivo (`image/png`, `jpeg`, `webp`), no la cámara. | Igual que arriba: no se ha leído el selector de archivos de la base. |
| Micrófono y dictado | En la web, `overlay/src/lib/browser-speech.ts` usa el reconocedor del navegador (`SpeechRecognition` o `webkitSpeechRecognition`) cuando no es la ventana de Mac. Si el navegador no lo tiene, el código avisa que no se puede. `DictationMeter.tsx` pide el micrófono solo para dibujar las barras. El dictado de Apple (el ayudante Swift) va dentro del DMG de Mac, no en la web. El parche `90-microfono-web.patch` engancha ese reconocedor. | No se ha dictado en un iPhone. Si Safari no ofrece el reconocedor, el dictado no arranca. Eso no se ha medido. |
| Segundo plano | El trabajador solo muestra avisos. No deja la conversación trabajando con la pantalla apagada. | No se ha medido cuánto tarda iOS en dormir la página. |
| Sesión | Se entra con usuario y contraseña. La cookie se marca segura cuando la dirección es https (`overlay/server/routes/local-accounts.ts`). Cuánto dura la cookie está en `sessions.ts` de la base, que no está copiado en este repositorio: no se cita un número de días. La documentación de OpenMausBot de la web del teléfono dice que, si el icono de la pantalla de inicio guarda los datos aparte, hay que volver a identificarse. | No se ha comprobado si en nuestro OpenBot la sesión de Safari y la del icono son la misma. |

## c) Recomendación

### Mac

Construir **nuestra** ventana con la carcasa Electron del commit fijado, después de los parches que ya tenemos, con nuestro nombre y nuestro logo. La ventana abre el OpenBot de Railway. No arranca un segundo Hermes en el Mac. No se reparte el DMG de ellos.

A favor: es la misma pantalla que la web, los dos socios entran al mismo sitio, no se reescribe el chat, y la carcasa ya sabe cargar un servidor https.

En contra: hace falta un Mac para construirla (Swift y Xcode, según el README de ellos). La primera vez macOS puede decir que el desarrollador no está identificado, porque no firmamos. Hay que vigilar que las actualizaciones no salgan del GitHub de ellos. No está probado en vivo contra Railway.

### iPhone

Dejar el **icono de la pantalla de inicio** (Safari → Compartir → Añadir a pantalla de inicio). Es la misma pantalla. Los avisos ya están escritos para ese caso.

A favor: no hay que pagar Apple, no hay revisión de la tienda, y el código de la app nativa no está para retocarlo.

En contra: no sale en la App Store. Compartir desde Fotos hacia OpenBot, la cámara directa y el dictado de Apple no están en nuestro overlay; el dictado depende de que el navegador lo ofrezca, y eso no se ha probado. La sesión del icono puede pedir la contraseña otra vez. Sin un iPhone no se ha visto.

No reutilizar la app «MausBot» de la tienda: otra marca, otro vendedor, se empareja con un ordenador o con su nube, y no hay código que parchear.

### La cuenta de Apple

La página de alta de Apple, leída el 2026-11-29, dice que el programa vale **99 USD al año** y que el precio en otra moneda se ve al pagar: [Enrollment](https://developer.apple.com/programs/enroll/). No se ha llegado a la pantalla en euros, así que no se afirma que sean 99 €.

No hace falta para la web, ni para el icono de la pantalla de inicio, ni para un DMG sin firma. Sí hace falta para la App Store, para TestFlight y para notarizar el Mac de forma que abra sin el aviso de desarrollador no identificado. Existe una cuenta gratuita de desarrollador ([la página del programa](https://developer.apple.com/programs/) la describe: Xcode y probar en el propio aparato). Cuántos días dura una instalación hecha con la cuenta gratuita no se ha vuelto a leer en la web de Apple en esta investigación; no se copia aquí el «7 días» que decía la PR #2.

Recomendación de coste: **no pagar ahora.**

## El arnés

Se instaló `rsc-harness` 4.2.1 (`npx @ericrisco/rsc@4.2.1`, plan `7803fee79ef3d077a4b98693a2bdb7912dd26ff50a3845e0380098b46ee60313`). El 2026-11-29, en esta máquina:

- `rsc spec gate`: las 5 specs pasan (las 3 nuevas y las 2 sustituidas). Salida 0.
- `rsc doctor`: `Harness health: healthy`, salida 0. `Onboarding readiness: pending` porque la constitución sigue en borrador, a propósito, hasta que Dani la ratifique. Eso no cambia la salida.

Las skills del arnés quedan en la máquina (la instalación las deja fuera de git). En otro ordenador se recuperan con `npx @ericrisco/rsc@4.2.1 sync`. La versión queda escrita en `.rsc.json`.

## Qué no se ha podido verificar

- Abrir la ventana en un Mac, ni el icono en un iPhone.
- Llamar al servidor de Railway (pedido: no tocarlo), ni comprobar en vivo `/.well-known/openmausbot/environment`.
- Descargar un DMG y mirar su firma.
- El diff completo entre el commit fijado y la última `main`.
- Si el chat de la base (el que no está en este repositorio) ya tiene compartir o cámara.
- Si Safari en el iPhone de Dani ofrece el reconocedor de voz.
- El precio en euros de la cuenta de Apple, y la caducidad de una instalación con cuenta gratuita.
