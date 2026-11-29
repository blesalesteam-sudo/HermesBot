# Cómo se revisa este repositorio

> Borrador, igual que la constitución. No obliga hasta que Dani ratifique `02-DOCS/wiki/sdd/constitution.md`.

## Qué es un fallo de verdad aquí

- La ventana del Mac pide una clave de pago por uso cuando Dani ya tiene sesión de Claude.
- La web que ya usan los socios deja de abrir, de entrar o de hablar con Hermes.
- Una clave, un token o el texto de una suscripción aparece en el repositorio o en un mensaje de commit.
- La página de la ventana puede leer o ejecutar cosas del Mac por su cuenta, sin pasar por el proceso principal.

## Dónde no mirar

- `web/server/vendor/` (código copiado de Hermes, no se edita a mano).
- `node_modules/`, `dist/`, `desktop/renderer-dist/`, `desktop/release/`.
- `.rsc/` salvo que el cambio sea del propio arnés.

## Tope de nimiedades

Como mucho 3 nimiedades por revisión. El resto se tira.

## Siempre lo mira una persona

Usar la suscripción de Claude, firmar la app del Mac, y cualquier cosa que ofrezca esa suscripción a alguien que no sea Dani.

Esto solo avisa. Para que el arnés lo impida solo, hay que apuntarlo en `.rsc/sello-config.json` (`risk.raise`). No se ha hecho: la constitución sigue en borrador.

## El resumen empieza por un recuento

«3 hallazgos: 1 bloqueo, 2 nimiedades», y después el detalle.
