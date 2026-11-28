# hermesBot en el Mac

La misma pantalla de chat, en una ventana de tu MacBook. Quien escribe es **Claude Code**,
con la suscripción que ya tienes (Pro o Max). No hace falta pegar una clave de pago por uso.

Esto es para ti, en tu propio Mac. No sirve para dárselo a otra persona ni para montar un
servicio: la suscripción de Claude es personal y Anthropic no deja ofrecerla a terceros.

## Qué necesitas

- Mac con Apple Silicon (el MacBook Air vale).
- [Node.js](https://nodejs.org) 22, el de la web oficial. En la Terminal, `node -v` tiene que decir v22.
- Claude Code instalado **y con la sesión iniciada** (la misma cuenta de la suscripción).

Si todavía no tienes Claude Code, en la Terminal:

```bash
npm install -g @anthropic-ai/claude-code
claude
```

`claude` abre el navegador. Entra con tu cuenta. Cuando diga que ya estás dentro, ciérralo.

## Arrancarla para probar (desarrollo)

En la Terminal, dentro de la carpeta del proyecto:

```bash
npm install
npm run electron:dev
```

La primera vez tarda un poco: baja Electron y la librería de Claude. Se abre una ventana.

Si no encuentra `claude`, o no hay sesión, el chat lo dice en español y repite el comando
de arriba. Si en la Terminal existe `ANTHROPIC_API_KEY`, sale un aviso: Claude usaría esa
clave (se paga aparte) en vez de la suscripción. Quítala y vuelve a abrir la app.

Para ver la interfaz sin gastar la suscripción:

```bash
HERMESBOT_ENGINE=simulado npm run electron:dev
```

Ese motor contesta con un texto de prueba. No llama a Claude.

## Generar la aplicación (.app y .dmg)

En el Mac, en la misma carpeta:

```bash
npm run electron:build
```

Cuando termine, en `desktop/release/` hay:

- `hermesBot-0.1.0-arm64.dmg`
- un zip con `hermesBot.app`

No está firmada (no hay cuenta de desarrollador de Apple). macOS la bloquea al primer doble clic.
Para abrirla: clic derecho sobre **hermesBot** → **Abrir** → **Abrir**. Solo hace falta la primera vez.

Si macOS insiste, en Ajustes del Sistema → Privacidad y seguridad, baja hasta el aviso de
hermesBot y pulsa **Abrir de todas formas**.

## Cambiar de motor

Ajustes (el engranaje) → **Motor**.

- **Claude Code** (el de siempre): tu suscripción, con herramientas, MCP que ya tengas en
  `claude`, conversación que continúa y botón de parar.
- **Hermes**: el motor de la versión web. No se ha borrado. En el Mac solo responde si Hermes
  está instalado (`hermes` en la Terminal) o si arrancas la app con estas dos variables, las
  mismas de la web:

  ```bash
  export HERMES_CORE_URL=ws://127.0.0.1:8080/gateway
  export HERMES_INTERNAL_TOKEN=la-clave-interna
  npm run electron:dev
  ```

  Si no está, el chat lo explica y puedes volver a Claude Code.
- **Simulado**: respuestas falsas, para probar la ventana.

La elección se guarda en el Mac.

## Dónde se guardan las cosas

Solo en este Mac, nada en la nube:

`~/Library/Application Support/hermesBot/`

Ahí están las conversaciones, los bots y el motor elegido. Los archivos que adjuntas se copian
en la subcarpeta `adjuntos`.

## Limitaciones

- Telegram, WhatsApp, widgets, el capturador y las copias de la web siguen en la versión web.
  En el escritorio, las herramientas son las de Claude Code (leer y editar archivos del Mac,
  terminal, web, y los MCP que ya configuraste con `claude`). Cada cosa delicada pide permiso
  en el chat.
- Corregir un mensaje o pedir otra respuesta no borra el turno dentro de Claude: se le pide
  que ignore la respuesta anterior. Una conversación nueva sí empieza de cero.
- La app abierta desde el icono no ve las variables de la Terminal. Si `claude` está en
  `/opt/homebrew/bin` o en `~/.local/bin`, la app lo busca ahí igual.
- No se ha podido probar con tu sesión real de Claude desde la máquina donde se escribió
  este código. Ahí solo corre el motor simulado. En tu Mac falta comprobar: que `claude`
  responde, que la conversación sigue al día siguiente, que una herramienta pide permiso y
  que Parar corta la respuesta.

## Si algo falla

1. En la Terminal: `claude auth status`
2. Si pide entrar: `claude`
3. Cierra hermesBot y ábrela otra vez.

La web (Railway, el chat de los dos socios) no cambia por tener esta ventana.
