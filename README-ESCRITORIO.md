# hermesBot en el Mac

La misma pantalla de chat, en una ventana. El motor con el que arranca es **Hermes**, igual que en la web, con la suscripción de OpenAI que ya tenéis conectada allí. Claude Code y un motor de prueba están en Ajustes, por si quieres otro.

Dani y Ezequiel pueden abrir cada uno su ventana, entrar con su usuario y ver el mismo chat. El motor de ese modo es el del servidor, no una suscripción distinta para cada uno.

## Instalar (Dani y Ezequiel)

Sin Terminal. El mismo archivo vale para un Mac con chip Apple y para uno Intel.

1. Entra en [Releases](https://github.com/blesalesteam-sudo/HermesBot/releases).
2. En la última versión, descarga el `.dmg`.
3. Ábrelo y arrastra hermesBot a Aplicaciones.
4. La primera vez el Mac avisa de que el desarrollador no se puede comprobar, porque la app no está firmada. Clic derecho sobre hermesBot en Aplicaciones → Abrir → Abrir.
5. Si ese clic no sale o el Mac lo vuelve a bloquear: Ajustes del Sistema → Privacidad y seguridad → Abrir igualmente.

## Publicar una versión

Hace falta que este cambio ya esté en la rama por defecto del repositorio. Si no, el botón no aparece. Con una de estas dos basta. No las hagas a la vez para el mismo número.

**Botón.** En GitHub: Actions → Publicar el escritorio → Run workflow. En «versión» escribe `0.1.0` (tres números, sin la v). Cuando el círculo quede verde, el `.dmg` está en Releases.

**Tag.** En GitHub: Releases → Draft a new release. En el tag escribe `v0.1.0` (con la v y tres números) y publícalo sobre la rama por defecto. GitHub construye el `.dmg` en un Mac y lo engancha a esa release. No subas el archivo a mano.

No hay secretos de Apple. La app sale sin firma.

Si un día se paga la cuenta de desarrollador de Apple (99 € al año), la firma y la notarización se encienden en el bloque comentado de [`.github/workflows/release-desktop.yml`](.github/workflows/release-desktop.yml). Ahí están los nombres de los secretos. Hoy no se rellena ninguno.

## Si la abres desde el código

Esto no hace falta para instalar. Es para quien va a cambiar la ventana.

- Mac con Apple Silicon (el MacBook Air vale).
- [Node.js](https://nodejs.org) 22. En la Terminal, `node -v` tiene que decir v22.
- Para el modo de este Mac, sin servidor: Hermes en marcha (`hermes` en la Terminal) o estas dos variables, las mismas de la web:

```bash
export HERMES_CORE_URL=ws://127.0.0.1:8080/gateway
export HERMES_INTERNAL_TOKEN=la-clave-interna
```

Claude Code solo hace falta si lo eliges en Ajustes → Motor:

```bash
npm install -g @anthropic-ai/claude-code
claude
```

## Arrancar la ventana

En la carpeta del proyecto:

```bash
npm install
npm run electron:dev
```

Para ver la interfaz sin Hermes ni Claude:

```bash
HERMESBOT_ENGINE=simulado npm run electron:dev
```

## Conectar con Ezequiel (el servidor)

La ventana, en Ajustes → Motor → Servidor compartido, pide la dirección, el usuario y la contraseña. A partir de ahí es el mismo chat que la web: mismos usuarios, mismas conversaciones, y en Inteligencia se conectan las cuentas y se elige el modelo igual que allí.

### Dejar el servidor en Railway

No pongas claves en este archivo. Los nombres de las variables están en [`.env.example`](.env.example) y el paso a paso largo en [README.md](README.md). Resumen:

1. En Railway, proyecto nuevo desde este repositorio.
2. Servicio **hermes-core**: raíz `hermes-core`, disco en `/opt/data`, variable `HERMES_INTERNAL_TOKEN` (una frase larga, la misma en los dos servicios). Sin dirección pública.
3. Servicio **hermesbot-web**: raíz `web`, disco en `/data`, y estas variables (inventa los valores, no los copies de ningún chat):
   - `HERMES_CORE_URL` = `ws://hermes-core.railway.internal:8080/gateway`
   - `HERMES_INTERNAL_TOKEN` = la misma de hermes-core
   - `SESSION_SECRET` = otra frase larga
   - `DATA_DIR` = `/data`
   - `SETUP_CODE` = un código que solo vosotros sabéis
4. En el servicio web, Generate Domain. Esa https://… es la dirección que se pone en la ventana.
5. Ábrela en el navegador. Con el código de estreno crea la cuenta de Dani (administrador).
6. En la web, Ajustes → Inteligencia: conecta la suscripción de OpenAI, igual que siempre. Ese es el motor del servidor.
7. Ajustes → Usuarios → añadir a Ezequiel (su usuario y una contraseña).
8. En el Mac de cada uno: Ajustes → Motor → Servidor compartido. Dirección, su usuario, su contraseña, Entrar.

Para volver a la ventana de este Mac (Hermes local, o Claude si lo eliges): Ajustes → «Volver a este Mac».

## El instalador, a mano

El camino de Dani y Ezequiel es el `.dmg` de Releases, arriba. Este comando es para quien tiene el código en un Mac:

```bash
npm run electron:build
```

Deja un `.dmg` solo para chip Apple en `desktop/release/`. Tampoco está firmado. La primera vez, el mismo clic derecho → Abrir.

## Ajustes que solo están en la web

Sin servidor, Aplicaciones, Widgets, Capturador y Copias dicen que son de la web. Las rutinas tampoco se programan en local. Los MCP y las habilidades, en este Mac, son los de la carpeta `.claude` de tu usuario. Conectados al servidor, Inteligencia, las aplicaciones y el resto funcionan como en la web.

Si eliges Claude y en el entorno hay `ANTHROPIC_API_KEY`, la ventana avisa: esa clave se usaría en vez de la suscripción.

Las conversaciones del modo local se quedan en `~/Library/Application Support/hermesBot/`. La sesión del servidor (la cookie, no la contraseña) se guarda cifrada en el llavero del Mac.
