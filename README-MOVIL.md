# hermesBot en el iPhone

La misma pantalla que ya usas en el navegador y en el Mac. En el iPhone entras con tu usuario al servidor compartido. El bot es el de ese servidor: Hermes, con la suscripción de OpenAI. No hay una suscripción distinta para cada persona.

Claude Code y los archivos del Mac no están en el teléfono. La app lo dice en Ajustes.

Esta guía es para instalarla sin programar. No publica nada en la tienda.

## Antes de empezar

Hace falta un Mac. El iPhone se instala desde Xcode, y Xcode solo existe en el Mac.

También hace falta que el servidor de Railway tenga **este** cambio. La app no entra en el servidor de siempre hasta que este cambio esté desplegado allí. Hasta entonces la app se abre, pide la dirección y no consigue entrar. Cuando el cambio esté en Railway, la dirección es la misma que ya abres en el navegador.

## 1. Tener el proyecto en el Mac

1. Abre el pull request de esta rama en GitHub.
2. Arriba, donde pone el nombre de la rama, pulsa **Code** y después **Download ZIP**.
3. Descomprime el zip. Dentro hay una carpeta. Ahí está todo.

Si el proyecto ya está en el Mac por otro medio, usa esa carpeta. La que hay que abrir está en `mobile/ios/App`.

## 2. Instalar Xcode

1. En el Mac, abre la App Store.
2. Busca **Xcode**.
3. Pulsa **Obtener**. Es gratis y pesa mucho. Espera a que termine.
4. Ábrelo una vez y acepta la licencia si la pide. Si ofrece instalar componentes extra, acepta.

## 3. Probarlo antes en el simulador

El simulador es un iPhone dibujado en la pantalla del Mac. No caduca y no toca tu teléfono.

1. Abre **Xcode**.
2. **File → Open** (Archivo → Abrir).
3. Entra en la carpeta del proyecto, luego en `mobile`, luego en `ios`, luego en `App`.
4. Abre **App.xcodeproj**. No abras otra cosa.
5. La primera vez Xcode baja unas piezas. Arriba sale una barra de progreso. Espera a que desaparezca. Hace falta internet.
6. Arriba, en el centro, hay un menú con un nombre de iPhone. Elige cualquiera que diga **iPhone** y no sea tu teléfono de verdad (por ejemplo iPhone 16).
7. Pulsa el triángulo de **Play** (arriba a la izquierda).
8. Si pide un equipo de firma: **Xcode → Settings → Accounts**, pulsa **+** y entra con tu Apple ID. Es gratis. Vuelve al proyecto, pestaña **Signing & Capabilities**, y en **Team** elige tu nombre **(Personal Team)**.
9. Vuelve a pulsar el triángulo. Se abre una ventana con un iPhone. La primera pantalla pide la dirección del servidor.

En el simulador no hay cámara de verdad. Para una foto, el simulador puede usar una imagen de prueba. El resto del chat sí se puede probar si el servidor ya tiene este cambio.

## 4. Instalarla en tu iPhone con la cuenta gratuita

La cuenta gratuita de Apple deja instalar la app en tu iPhone. **A los 7 días deja de abrirse.** No se borra el chat del servidor. Para seguir usándola, conectas el iPhone otra vez y pulsas el triángulo. Vuelve a contar 7 días.

1. Conecta el iPhone al Mac con el cable. Desbloquéalo.
2. Si el iPhone pregunta si confías en el ordenador, pulsa **Confiar** y escribe el código del teléfono.
3. En Xcode, en el mismo menú de arriba donde elegiste el simulador, elige **tu iPhone** (sale su nombre).
4. Si Xcode dice que el teléfono no está preparado, déjalo un momento. A veces pide activar el modo desarrollador: en el iPhone, **Ajustes → Privacidad y seguridad → Modo de desarrollador**, actívalo y reinicia.
5. En el proyecto, pestaña **Signing & Capabilities**:
   - Marca **Automatically manage signing**.
   - En **Team**, elige tu nombre **(Personal Team)**.
6. Si sale un error rojo diciendo que el identificador no está disponible, cambia **Bundle Identifier**. Ahora pone `com.hermesbot.ios`. Cámbialo por algo que solo uses tú, por ejemplo `com.daniblazquez.hermesbot`. Una sola palabra, sin espacios.
7. Pulsa el triángulo. Xcode instala la app y la abre.
8. Si el iPhone dice que el desarrollador no es de confianza: **Ajustes → General → VPN y gestión de dispositivos** (en algunos iPhone pone **Gestión de dispositivos**). Pulsa tu Apple ID y después **Confiar**.
9. Abre **hermesBot** en el iPhone.

No hace falta la cuenta de 99 € para estos pasos. Por eso el proyecto **no** lleva activados los avisos de Apple: con esa capacidad encendida, la cuenta gratuita no puede instalar la app.

## 5. Entrar

1. En la primera pantalla escribe la dirección del servidor. Es la misma que abres en el navegador, la de Railway. Empieza por `https://`.
2. Pulsa **Continuar**.
3. Entra con tu usuario y tu contraseña, los mismos de la web.
4. La próxima vez que abras la app no vuelve a pedir la contraseña. La sesión se queda en el llavero del iPhone. La contraseña no se guarda.
5. Para salir: Ajustes → Cerrar sesión. La dirección se recuerda. **Usar otro servidor** la olvida.

Qué puedes hacer, igual que en la web:

- Escribir y ver la respuesta crecer. Parar. Cambiar de conversación.
- El botón **+** adjunta una foto de la cámara, una del carrete o un archivo. La foto se ve en pequeño.
- Si el bot pide permiso o hace una pregunta, la tarjeta espera tu respuesta.
- El gesto de deslizar desde el borde izquierdo vuelve a la lista de bots.
- Ajustes → Apariencia cambia el modo claro u oscuro.
- En Ajustes se lee que Claude Code y los archivos del Mac no están en el iPhone.

El teclado no debería tapar la caja de escribir. El hueco de la cámara deja el texto por debajo.

## 6. Cuando paguéis la cuenta de 99 €

Esto no se hace ahora. Es el camino para cuando exista la cuenta de desarrollador de Apple.

### Subirla al canal de pruebas (TestFlight)

1. Entra en [developer.apple.com](https://developer.apple.com) con el Apple ID y apúntate al programa de 99 € al año. Apple tarda un poco en aceptarlo.
2. En Xcode, **Signing & Capabilities**, cambia **Team** a ese equipo de pago (ya no pone Personal Team).
3. Menú **Product → Archive**. Espera a que termine.
4. Se abre el organizador. Pulsa **Distribute App → App Store Connect → Upload**. Sigue las pantallas con las opciones que vienen marcadas.
5. Entra en [App Store Connect](https://appstoreconnect.apple.com). Crea la app si aún no existe, con el mismo identificador (`com.hermesbot.ios` o el que hayas puesto).
6. Pestaña **TestFlight**. Cuando Apple termine de revisarla (a veces minutos, a veces un día), añade el correo de Dani y el de Ezequiel.
7. En el iPhone, instala la app **TestFlight** desde la tienda, abre la invitación y pulsa instalar.

Esa copia no caduca a los 7 días. Sigue siendo una prueba, no la tienda pública.

### Avisos con la app cerrada

Sin este paso el chat funciona. El aviso solo hace falta cuando el bot termina o pide algo y la app no está abierta.

En el Mac, con la cuenta de pago:

1. En Xcode, pestaña **Signing & Capabilities**, pulsa **+ Capability**.
2. Añade **Push Notifications**.
3. Añade **Background Modes** y marca **Remote notifications**.
4. Vuelve a hacer **Archive** y súbela, como en el apartado anterior.

En el servidor de Railway, en las variables del servicio de la web, sin pegarlas en el código:

| Variable | Qué es |
| --- | --- |
| `APNS_KEY_ID` | El identificador de la clave, 10 letras, en Apple Developer → Keys |
| `APNS_TEAM_ID` | El identificador del equipo, también en la cuenta de Apple |
| `APNS_KEY` | El contenido del archivo `.p8` que Apple deja bajar **una sola vez**. Los saltos de línea se escriben como `\n` |
| `APNS_BUNDLE_ID` | El identificador de la app. Si no lo pones, se usa `com.hermesbot.ios` |
| `APNS_PRODUCTION` | `1` cuando la app sale por TestFlight o la tienda. Vacío mientras se instala desde Xcode |

La clave `.p8` se crea en [developer.apple.com](https://developer.apple.com) → **Keys** → **+** → marca **Apple Push Notifications service (APNs)**.

En el iPhone, Ajustes de hermesBot → **Avisarme cuando pase algo**. Si el servidor aún no tiene esas variables, el teléfono queda apuntado y el texto dice que los avisos llegarán cuando estén. No se llama a Apple hasta entonces.

## Si algo sale mal

- **No llego a esa dirección.** Revisa que empiece por `https://` y que el iPhone tenga internet. Si el servidor todavía no tiene este cambio, tampoco podrá entrar.
- **El servidor no abrió la sesión de la app.** El servidor que contestó es uno antiguo, sin este cambio.
- **Xcode no deja pulsar el triángulo.** Mira la pestaña Signing. Tiene que haber un Team elegido y el identificador no puede estar repetido.
- **La app se abre y se cierra al momento.** Vuelve a pulsar el triángulo con el iPhone desbloqueado. Si han pasado más de 7 días, hay que instalarla otra vez desde Xcode.
- **No sale el aviso con la app cerrada.** Con la cuenta gratuita es normal. Hace falta el apartado de arriba.

## Qué cambió en el servidor

Solo lo necesario para que el iPhone entre. La web y la ventana del Mac siguen igual.

- El servidor acepta el origen de la app (`capacitor://localhost`, y el antiguo `ionic://localhost`). Cualquier otra página sigue sin poder entrar.
- Al entrar **desde la app**, la respuesta incluye un pase además de la cookie de siempre. Al entrar **desde el navegador**, la respuesta no lleva ese pase. La cookie no cambia.
- Las llamadas de la app llevan ese pase en la cabecera. La conexión en vivo lo lleva en el subprotocolo, porque el navegador del iPhone no puede poner cabeceras ahí.
- Esas respuestas llevan el permiso de navegador solo para el origen de la app, para que el teléfono pueda leerlas.
- Los avisos del iPhone se guardan en `/api/push/apns`. Sin las variables de arriba, se guarda el teléfono y no se llama a Apple. Los avisos del navegador que ya había no se tocan.

No hay claves nuevas en el repositorio. Las de Apple, cuando existan, van en las variables de Railway.
