# Decisiones

## 2026-11-29 — La app del iPhone envuelve la misma pantalla

Opciones: reescribir el chat en el lenguaje del iPhone; abrir la web dentro de una app; envolver la pantalla que ya existe y conectarla al servidor compartido.

Se envuelve la pantalla de `web/`. El proyecto del iPhone vive en `mobile/`. Cada persona entra con su usuario al servidor de Railway, igual que la web. La sesión se guarda en el llavero. Claude Code y los archivos del Mac no se ofrecen. Los avisos de Apple quedan preparados y apagados hasta que exista la cuenta de pago: no hay claves en el repositorio.

El servidor solo cambia lo imprescindible para aceptar a la app: el origen `capacitor://localhost` (y el antiguo `ionic://localhost`), un pase en la respuesta de entrada solo para ese origen, y ese mismo pase en la conexión en vivo. La cookie de la web no cambia. Un origen cualquiera sigue sin poder entrar.

## 2026-11-28 — Carril ASDD para la ventana del Mac

Opciones: contestar sin escribir; un documento corto (FTD); la cadena larga (ASDD).

Se usa ASDD. El cambio decide si la respuesta sale de la suscripción personal o de una clave, y si la página puede tocar el Mac. rsc, al instalarse, ya marcó autenticación como señal de complejidad.

## 2026-11-28 — El código de la ventana se queda

Opciones: borrar lo escrito antes de rsc y empezarlo otra vez; dejarlo y medirlo con el contrato.

Se deja. La spec y el plan se escribieron después y dicen dónde está cada pieza. Dani aún no ha aprobado la spec.

## 2026-11-29 — El instalador se publica sin firma

Opciones: que Dani construya el `.dmg` en su Mac con la Terminal; que GitHub lo construya en un Mac y lo deje en Releases; firmarlo ya con una cuenta de Apple.

Lo construye GitHub al subir un tag `v0.1.0` o al pulsar el botón, después de construir la web. Un solo archivo para el chip Apple y para Intel. No se firma: no hay secretos de Apple. La cuenta de 99 € queda apuntada, apagada, por si un día se paga.

## 2026-11-29 — Hermes es el motor con el que arranca

Opciones: Claude Code por defecto; Hermes por defecto, como la web.

Arranca Hermes, con la suscripción de OpenAI que ya usa el servidor. Claude Code y el motor de prueba se eligen en Ajustes. Dani y Ezequiel, conectados al servidor, comparten ese motor. No hay una suscripción distinta por persona.

## 2026-11-28 — Claude por la sesión del Mac, no por una clave

Opciones: pedir `ANTHROPIC_API_KEY`; usar el Agent SDK apoyado en el `claude` que ya está instalado y con sesión.

Se usa el SDK (`@anthropic-ai/claude-agent-sdk` 0.3.332) y, si está, el ejecutable `claude` del Mac. Si hay clave en el entorno, se avisa y no se esconde: Claude la usaría en vez de la suscripción. Si no hay `claude` o no hay sesión, la pantalla dice el comando.

## 2026-11-28 — Hermes no se borra

Opciones: quitar el motor de la web; dejarlo como segunda opción.

Se deja en Ajustes. Si en el Mac no está, la ventana lo explica. La web no cambia de cerebro.

## 2026-11-28 — Sin emoji, sin sync, sin permisos de git automáticos

Pedido de Dani al instalar rsc 4.2.1: `rsc git-permissions off`, `rsc knowledge-sync off`, y los archivos `.rsc/.no-gitmoji` y `.rsc/.no-auto-update`. La carpeta `.rsc/` no viaja en git (el propio rsc la ignora); `.rsc.json` sí, y ahí quedan `gitPermissions: false` y los opt-out de emoji, knowledge-sync y trunk-open.
