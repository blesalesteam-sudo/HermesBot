# OpenBot, fase 0 — para Dani

La app de verdad es la que ya está en el servidor (`hermesbot-next`). La carpeta `web/` es la beta vieja: no se usa. Las PR #1 y #2 se hicieron sobre esa beta y quedan obsoletas. Esta fase no ha escrito código de la app, no ha tocado Railway y no ha publicado nada.

## Qué recomiendo

**Mac.** OpenMausBot **sí trae app de Mac**. Es una ventana (Electron), no una app hecha en Swift ni en Tauri. Está en la versión que ya usamos y en la última. Se reparte como instalador firmado por ellos, con su nombre y su icono, y se actualiza sola desde su GitHub. Esa no nos sirve tal cual.

Sí se puede reutilizar la carcasa, sin reescribir la pantalla: la ventana ya sabe abrir un servidor. La nuestra debe abrir **el OpenBot de Railway**, con nuestro nombre y nuestro logo, y sin firma de Apple de momento. La primera vez el Mac avisará de que no reconoce al desarrollador; se abre igual.

**iPhone.** En el código público de hoy **no hay app de iPhone que podamos retocar** (la quitaron el 6 de octubre de 2026). En la App Store hay una, de sus autores, que habla con el ordenador de cada uno o con su nube. No es la nuestra.

Recomiendo el icono de la pantalla de inicio: Safari, Compartir, Añadir a pantalla de inicio. Es la misma pantalla. Los avisos con la app cerrada ya están preparados para ese icono. **No pagar la cuenta de Apple ahora** (ellos publican 99 USD al año; el precio en euros sale al pagar, no lo he visto).

El detalle, con enlaces y commits, está en `02-DOCS/wiki/openbot/investigacion-fase0.md`.

## Ratificado por Dani el 2026-11-29

La constitución ya obliga (v1.0.0). Sus respuestas:

1. **Mac:** la ventana abre el servidor de Railway; no lleva copia local.
2. **iPhone:** icono en la pantalla de inicio, sin App Store ni cuenta de Apple.
3. **Aviso del Mac:** se queda «desarrollador no identificado»; sin firma por ahora.
4. **Avisos:** al icono de OpenBot y también por WhatsApp o Telegram, con los bots que ya existen.
5. **Reglas de la casa:** sí, tal cual están en la constitución.

**Siguiente paso: fase 1 (app de Mac).**

## Fase 1, primer paso

En tu Mac, abrir una ventana de prueba que cargue la dirección de OpenBot en Railway. Entras tú, entra Ezequiel, y los dos veis la misma frase. Si eso falla, no se fabrica el instalador. Si funciona, el paso de después es el icono con nuestro logo, sin firma, y el icono del iPhone en la pantalla de inicio. Nada de tienda y nada de Railway tocado hasta que lo pidas.
