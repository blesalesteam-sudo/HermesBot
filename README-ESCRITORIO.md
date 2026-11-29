# hermesBot en el Mac

La misma pantalla de chat, en una ventana. El motor con el que arranca es **Hermes**, igual que en la web, con la suscripción de OpenAI que ya tenéis conectada allí. Claude Code y un motor de prueba están en Ajustes, por si quieres otro.

Dani y Ezequiel pueden abrir cada uno su ventana, entrar con su usuario y ver el mismo chat. El motor de ese modo es el del servidor, no una suscripción distinta para cada uno.

## Qué necesitas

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

## El instalador

En el Mac:

```bash
npm run electron:build
```

En `desktop/release/` queda el `.dmg`. No está firmado. La primera vez: clic derecho sobre hermesBot → Abrir → Abrir.

## Ajustes que solo están en la web

Sin servidor, Aplicaciones, Widgets, Capturador y Copias dicen que son de la web. Las rutinas tampoco se programan en local. Los MCP y las habilidades, en este Mac, son los de la carpeta `.claude` de tu usuario. Conectados al servidor, Inteligencia, las aplicaciones y el resto funcionan como en la web.

Si eliges Claude y en el entorno hay `ANTHROPIC_API_KEY`, la ventana avisa: esa clave se usaría en vez de la suscripción.

Las conversaciones del modo local se quedan en `~/Library/Application Support/hermesBot/`. La sesión del servidor (la cookie, no la contraseña) se guarda cifrada en el llavero del Mac.
