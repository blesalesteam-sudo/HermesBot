# OpenBot

La aplicación es **OpenBot**. El código está en [`hermesbot-next/`](hermesbot-next/): el chat, los bots, los usuarios, WhatsApp, Telegram y los avisos. Hermes Agent va en la misma imagen, así que la app y el motor arrancan juntos.

Cómo está montada, cómo se despliega en Railway y cómo se conecta la suscripción está en [`hermesbot-next/README.md`](hermesbot-next/README.md).

## Qué hay en el repositorio

| Pieza | Carpeta | Para qué sirve |
|---|---|---|
| OpenBot | `hermesbot-next/` | La app. En Railway el servicio usa esta carpeta como raíz, un volumen en `/opt/data` y un dominio público. |
| hermes-core | `hermes-core/` | El cerebro suelto de la beta antigua, con el puente que le dejaba entrar a esa web. OpenBot lleva el suyo dentro de `hermesbot-next/` y no llama a esta carpeta. |

## Desplegar OpenBot

1. En Railway, el servicio de la app tiene **Root Directory** en `hermesbot-next`.
2. Un disco montado en `/opt/data`.
3. Un dominio público. La configuración de construcción está en [`hermesbot-next/railway.json`](hermesbot-next/railway.json).
4. Las variables que hay que poner a mano están en [`.env.example`](.env.example) y se explican en [`hermesbot-next/README.md`](hermesbot-next/README.md).

## La beta `web/`

La beta antigua (servicio `hermesbot-web`, carpeta `web/`) ya no está en el repositorio, para que no se confunda con OpenBot.

Ese borrado no cambia Railway. Si allí sigue un servicio con **Root Directory** `web`, el siguiente despliegue de ese servicio no encontrará la carpeta. Hay que retirarlo o apuntarlo a `hermesbot-next`.
