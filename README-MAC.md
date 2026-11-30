# OpenBot para el Mac: guía paso a paso

Esta guía es para Dani. No hace falta saber programar. Si algo no sale, mira el último apartado.

## 1. Qué es

- Es la web de OpenBot (la de Railway) metida en una ventana del Mac, con su icono en el Dock.
- Se ve y funciona **igual que la web**. No añade nada nuevo.
- Cada socio entra con su propio usuario y su contraseña (Dani con el suyo, Ezequiel con el suyo).
- Las mejoras propias de la app de Mac irán en una fase posterior.
- La app no guarda un OpenBot en tu Mac. Solo abre el servidor de Railway, sin preguntar la dirección. Sin internet, no hay chat.

## 2. Publicar una versión empujando un tag

No hace falta fusionar nada. El instalador se fabrica cuando se empuja a GitHub un tag (una etiqueta) con el nombre `openbot-mac-vX.Y.Z`, desde la rama `openbot/fase1-mac`. GitHub usa el workflow del commit etiquetado, así que funciona sin tocar la rama por defecto.

En Terminal, dentro de la carpeta del repositorio y con la rama `openbot/fase1-mac` al día (el ejemplo es la versión `0.1.0`):

```
git checkout openbot/fase1-mac
git tag openbot-mac-v0.1.0
git push origin openbot-mac-v0.1.0
```

- El nombre del tag manda: `openbot-mac-v0.1.0` fabrica la versión `0.1.0`. Tiene que ser tres números con puntos (`X.Y.Z`). Si no, el workflow falla y lo dice.
- Seguir cómo va: pestaña **Actions** de https://github.com/blesalesteam-sudo/HermesBot, el trabajo se llama **Release Mac**.
- Cuánto tarda: es una estimación, aún no se ha medido. Calcula entre 10 y 25 minutos. Primero pasa unas pruebas en Linux y luego construye en un Mac de GitHub.
- Si ya existe un release con esa versión, el workflow se para y avisa. Usa otro número (`0.1.1`) y un tag nuevo.

Alternativa a mano: si el workflow ya está en la rama por defecto, en **Actions > Release Mac > Run workflow** se escribe la versión en el cuadro. Mientras no esté ahí, ese botón no sale: usa el tag.

## 3. Dónde queda el `.dmg`

De dos sitios, para que no dependa de uno:

1. **Releases** del mismo repositorio (en la página principal, a la derecha): busca **OpenBot para el Mac 0.1.0** (etiqueta `openbot-mac-v0.1.0`). Dentro está `OpenBot-0.1.0-universal.dmg` y un archivo `.sha256` (una huella para comprobar la descarga; puedes ignorarlo). Esa es la dirección para compartir.
2. **Artifact del run**: en **Actions**, abre la ejecución y baja `OpenBot-mac-0.1.0` desde «Artifacts», abajo. Es un `.zip` que lleva dentro el `.dmg`.

**Si instalaste la 0.1.0**: tenía un fallo (pantalla en blanco y aviso del llavero «OpenBot Safe Storage»). Instala la **0.1.1** encima (tag `openbot-mac-v0.1.1`); la ventana sale al instante, sin esperar al llavero.

**Si sale «OpenBot Safe Storage»**: es macOS guardando las cookies de la sesión cifradas. Escribe la contraseña de inicio de sesión del Mac y pulsa **Permitir siempre**; sale una sola vez. Si pulsas Denegar, la app abre igual, pero puede pedirte entrar de nuevo.

Si no se puede hacer el universal, saca un `.dmg` por chip: `-arm64` para Mac con chip de Apple (M1 o posterior) y `-x64` para Mac con Intel. La ficha del release lo dice.

## 4. Instalar en el Mac (para Dani y para Ezequiel)

1. Baja el archivo `.dmg` desde Releases.
2. Haz doble clic en el `.dmg`. Se abre una ventana.
3. Arrastra **OpenBot** a la carpeta **Aplicaciones**.
4. Abre **Aplicaciones**. La **primera vez**, haz clic derecho sobre OpenBot > **Abrir** > **Abrir**.

macOS avisará de «desarrollador no identificado». Es normal: la app no lleva firma de Apple porque eso exige una cuenta de pago.

**Si no te deja abrirla o dice que está dañada** (en macOS 15 o posterior, el clic derecho puede no bastar):

1. Intenta abrir OpenBot una vez y cierra el aviso.
2. Ve a **Ajustes del Sistema > Privacidad y seguridad**.
3. Baja hasta ver «OpenBot» y pulsa **Abrir igualmente**. Pon la contraseña del Mac.

**Último recurso** (solo si lo anterior no funciona). Abre **Terminal** (búscala con ⌘ + barra espaciadora) y pega esto:

```
xattr -dr com.apple.quarantine /Applications/OpenBot.app
```

Explicación: macOS marca lo que bajas de internet con una etiqueta de «desconfía». Este comando quita esa etiqueta solo de OpenBot.

Para actualizar: baja el `.dmg` nuevo e instálalo encima. La app no se actualiza sola.

## 5. Primer arranque

1. Abre OpenBot. **No pide ninguna dirección**: abre directamente el OpenBot de Railway (`https://hermesbot-next-production.up.railway.app`).
2. Mientras carga, verás una pantalla con el logo y «Cargando OpenBot…». Luego sale la web.
3. Entra con tu usuario y tu contraseña, como en la web. Ezequiel hace lo mismo en su Mac, con su usuario.
4. Si no hay conexión o el servidor no contesta, sale «No se puede conectar con OpenBot» con dos botones: **Reintentar** y **Cambiar servidor…**.

Para usar otro servidor: en la barra de menús de arriba, **OpenBot > Cambiar servidor…**. La dirección que pongas se guarda y, a partir de entonces, manda sobre la de por defecto.

Para cambiar la dirección de por defecto para todos (si Railway cambia de dominio): se edita una sola línea, `URL_POR_DEFECTO` en `openbot-mac/overlay/electron/openbot-config.mjs`, y se publica una versión nueva.

## 6. Probarla antes desde el código (Terminal)

Sirve para ver la app antes de publicar nada. Es opcional. Necesitas **Node 24 o más nuevo** (Node es el programa que ejecuta estas herramientas; se baja de https://nodejs.org).

Terminal es la ventana de texto del Mac. Pega estos comandos **uno a uno**:

```
git clone https://github.com/blesalesteam-sudo/HermesBot.git
cd HermesBot
git checkout openbot/fase1-mac
cd openbot-mac
npm ci
```

`npm ci` instala las herramientas (tarda unos minutos y baja bastante).

Ahora, descargar la base, ponerle los parches de OpenBot y construir la app de prueba. Si tu Mac tiene chip de Apple (M1 o posterior):

```
npm run descargar
npm run parchear
npm run construir -- --version 0.0.1 --solo-dir --arch arm64
open .trabajo/omb/release/mac-arm64/OpenBot.app
```

Si tu Mac es Intel, cambia `arm64` por `x64` y la carpeta `mac-arm64` por `mac`.

Qué hace cada paso:

- `descargar`: baja la base (OpenMausBot) en la versión exacta fijada.
- `parchear`: le aplica los cambios de OpenBot (nombre, logo, sin actualizador, abre el servidor de Railway).
- `construir … --solo-dir`: arma la app sin hacer el `.dmg`. Queda en `openbot-mac/.trabajo/omb/release/`.
- `open …`: la abre. Si macOS se queja, es el mismo aviso del apartado 4.

Si `open` dice que no encuentra la carpeta, mira qué hay con `ls .trabajo/omb/release`.

Para pasar las pruebas automáticas (opcional):

```
npm test
```

## 7. Qué no está comprobado todavía y qué hacer si falla

Todo se ha probado en Linux: las pruebas pasan, los parches encajan y la app arranca contra un servidor de mentira. **Nunca se ha probado en un Mac**, porque el `.dmg` solo se puede fabricar en uno. Sin comprobar (los criterios marcados «Mac» de la spec):

- Que el workflow construya de verdad el `.dmg` universal.
- Que el Dock y los menús digan OpenBot con su logo, y que no salga «OpenMausBot» en ningún sitio.
- Que la app abra el OpenBot de Railway sin preguntar y se vea la pantalla de carga con el logo antes de la web.
- Que sigas dentro al cerrar con ⌘Q y volver a abrir, y que Dani y Ezequiel se vean escribir.
- Que los enlaces se abran en el navegador, y el aviso «No se puede conectar con OpenBot» con «Reintentar» y «Cambiar servidor…», y guardar otra dirección desde **OpenBot > Cambiar servidor…**.
- Los avisos del Centro de notificaciones con la app abierta.
- Que sea igual que la web de Railway.

Si algo falla:

1. Haz una **captura de pantalla** (⌘ + Mayús + 4) o copia el texto del error.
2. Anota qué estabas haciendo (en qué paso de esta guía).
3. Mándalo. Si fue en GitHub Actions, manda el enlace de la ejecución que falló.
