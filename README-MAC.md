# OpenBot para el Mac: guía paso a paso

Esta guía es para Dani. No hace falta saber programar. Si algo no sale, mira el último apartado.

## 1. Qué es

- Es la web de OpenBot (la de Railway) metida en una ventana del Mac, con su icono en el Dock.
- Se ve y funciona **igual que la web**. No añade nada nuevo.
- Cada socio entra con su propio usuario y su contraseña (Dani con el suyo, Ezequiel con el suyo).
- Las mejoras propias de la app de Mac irán en una fase posterior.
- La app no guarda un OpenBot en tu Mac. Solo abre el servidor de Railway. Sin internet, no hay chat.

## 2. Antes de nada: fusionar la PR

El botón para fabricar la app **solo aparece en GitHub cuando el workflow ya está en la rama por defecto**. Es una regla de GitHub: no deja lanzar a mano un workflow que solo existe en una rama de trabajo.

1. Abre la pull request (PR, la propuesta de cambios) de la rama `openbot/fase1-mac`.
2. Pulsa **Merge** (fusionar).
3. Ya puedes seguir con el apartado 3.

## 3. Publicar una versión desde GitHub Actions

Actions es la parte de GitHub donde se fabrican cosas solas. Aquí fabrica el instalador `.dmg`.

1. Entra en https://github.com/blesalesteam-sudo/HermesBot
2. Pulsa la pestaña **Actions**.
3. En la lista de la izquierda, pulsa **Release Mac**.
4. Pulsa el botón gris **Run workflow** (a la derecha).
5. En el cuadro de la versión escribe, por ejemplo, `0.1.0`. Tiene que ser tres números con puntos (`X.Y.Z`). Si no, falla.
6. Pulsa el botón verde **Run workflow**.

Cuánto tarda: es una estimación, aún no se ha medido. Calcula entre 10 y 25 minutos. Primero pasa unas pruebas en Linux y luego construye en un Mac de GitHub.

Dónde sale el `.dmg`:

1. Ve a la pestaña **Releases** del mismo repositorio (en la página principal, a la derecha).
2. Busca el que se llama **OpenBot para el Mac 0.1.0**. Su etiqueta (tag) es `openbot-mac-v0.1.0`.
3. Dentro está `OpenBot-0.1.0-universal.dmg` y un archivo `.sha256` (una huella para comprobar la descarga; puedes ignorarlo).

Si ya existe esa versión, el workflow se para y avisa. Elige otra, por ejemplo `0.1.1`.

Si no se puede hacer el universal, saca un `.dmg` por chip: `-arm64` para Mac con chip de Apple (M1 o posterior) y `-x64` para Mac con Intel. La ficha del release lo dice.

## 4. Instalar en el Mac

1. Baja el archivo `.dmg` desde Releases.
2. Haz doble clic en el `.dmg`. Se abre una ventana.
3. Arrastra **OpenBot** a la carpeta **Aplicaciones**.
4. Abre **Aplicaciones**. La **primera vez**, haz clic derecho sobre OpenBot > **Abrir** > **Abrir**.

macOS avisará de «desarrollador no identificado». Es normal: la app no lleva firma de Apple porque eso exige una cuenta de pago.

**Si dice que está dañada o no te deja abrirla** (en macOS 15 o posterior, el clic derecho puede no bastar):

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

1. Abre OpenBot. Verás una pantalla que pide la dirección.
2. Pega la dirección del OpenBot de Railway (la misma que usas en el navegador).
3. La app comprueba que es un OpenBot y la guarda. Las próximas veces abre directamente esa dirección.
4. Entra con tu usuario y tu contraseña, como en la web.
5. Ezequiel hace lo mismo en su Mac, con su usuario.

Para cambiar la dirección más tarde: en la barra de menús de arriba, **OpenBot > Cambiar servidor…**.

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
- `parchear`: le aplica los cambios de OpenBot (nombre, logo, sin actualizador, abre tu servidor).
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
- Que la primera apertura, guardar la dirección y reabrir funcionen.
- Que sigas dentro al cerrar con ⌘Q y volver a abrir, y que Dani y Ezequiel se vean escribir.
- Que los enlaces se abran en el navegador, y el aviso de «servidor no responde» con «Reintentar» y «Cambiar servidor…».
- Los avisos del Centro de notificaciones con la app abierta.
- Que sea igual que la web de Railway.

Si algo falla:

1. Haz una **captura de pantalla** (⌘ + Mayús + 4) o copia el texto del error.
2. Anota qué estabas haciendo (en qué paso de esta guía).
3. Mándalo. Si fue en GitHub Actions, manda el enlace de la ejecución que falló.
