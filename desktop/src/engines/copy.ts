// Textos que ve Dani cuando Claude Code o Hermes no están listos.
// Llevan el comando exacto, para poder copiarlo en la Terminal.

export const CLAUDE_INSTALL = `No encuentro Claude Code en este Mac, así que no puedo usar tu suscripción.

Instálalo y entra con tu cuenta. En la Terminal:

  npm install -g @anthropic-ai/claude-code
  claude

El comando \`claude\` abre el navegador para iniciar sesión (plan Pro o Max). Cuando hayas entrado, cierra hermesBot y ábrela otra vez.`

export const CLAUDE_LOGIN = `Claude Code está instalado, pero no hay sesión iniciada. Sin eso no puedo usar tu suscripción.

En la Terminal de tu Mac, ejecuta:

  claude

Inicia sesión con tu cuenta Pro o Max y vuelve a abrir hermesBot.`

export const CLAUDE_UNKNOWN = `Claude Code está instalado. No pude confirmar la sesión con \`claude auth status\`.

Si al escribir no contesta, abre la Terminal y ejecuta:

  claude`

export const API_KEY_WARNING = 'Hay una ANTHROPIC_API_KEY en el entorno. Claude la usaría en lugar de tu suscripción y el uso se pagaría aparte. Si quieres la suscripción, quita esa variable y vuelve a abrir hermesBot.'

export const HERMES_HELP = `El motor Hermes es el de la versión web. En este Mac no está listo.

Si tienes Hermes instalado, en la Terminal debe existir el comando \`hermes\`. Si el gateway está en otra dirección, arranca hermesBot así:

  export HERMES_CORE_URL=ws://127.0.0.1:8080/gateway
  export HERMES_INTERNAL_TOKEN=la-clave-interna
  npm run electron:dev

La web no se ha borrado: este motor solo responde si lo eliges en Ajustes. Si no tienes Hermes aquí, deja Claude Code, que es el motor por defecto.`

export const HERMES_NEEDS_TOKEN = `Hay una dirección de Hermes (HERMES_CORE_URL) pero falta la clave interna.

En la Terminal, antes de abrir hermesBot:

  export HERMES_INTERNAL_TOKEN=la-misma-clave-que-en-la-web
  npm run electron:dev`

export function apiKeyWarning(env: NodeJS.ProcessEnv): string | undefined {
  const key = env.ANTHROPIC_API_KEY?.trim()

  return key ? API_KEY_WARNING : undefined
}
