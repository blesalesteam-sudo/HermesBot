# Diario de decisiones

Lo que aquí está «propuesto» no obliga. Obliga cuando Dani lo ratifica en la constitución. Ratificada el 2026-11-29 (v1.0.0).

| Fecha | Estado | Decisión | Opciones | Por qué |
|------|--------|----------|----------|---------|
| 2026-11-29 | ratificado por Dani, 2026-11-29 | La ventana del Mac es la misma app del servidor de Railway, construida con la carcasa Electron que OpenMausBot ya trae, con nuestro nombre y nuestro logo, sin firma de Apple. El iPhone sigue siendo el icono de la pantalla de inicio. | A) Eso. B) Repartir el `.dmg` publicado de OpenMausBot tal cual. C) Una app nueva, escrita desde cero. D) App de iPhone en la App Store. | La investigación (`02-DOCS/wiki/openbot/investigacion-fase0.md`) vio que la carcasa ya abre un servidor remoto, que el `.dmg` publicado es de otra marca y se actualiza solo desde su GitHub, y que el código del iPhone ya no está en el repositorio público. No se ha construido ninguna ventana en esta fase. |
| 2026-11-29 | ratificado por Dani | Los avisos llegan al icono de OpenBot y también por WhatsApp o Telegram, reutilizando `server/canales` y `server/grupos`. | A) Solo el icono (recomendación de la fase 0). B) Icono y WhatsApp o Telegram. | Dani eligió B por si el icono falla. El código de B ya existe; no se crean canales nuevos. |
