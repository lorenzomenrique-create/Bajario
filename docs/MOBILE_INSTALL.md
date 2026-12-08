# Instalar Bajario 0.2.0

Actualización 0.2.1 en preparación (08/12/2026): incluye la corrección de gestos del mapa Android. Pendientes compilación del APK, comprobación de firma frente a 0.2.0 y publicación. No desinstalar la versión anterior para actualizar.

## Android

La versión se publica en https://github.com/lorenzomenrique-create/Bajario/releases/tag/v0.2.0 y el APK está disponible desde el 21/10/2026. Compilación nativa aprobada y SHA-256 de la descarga comprobado. Descargar el archivo `bajario-0.2.0-android.apk`, no el archivo de bundles ni el código fuente. El repositorio es público desde el 07/12/2026 y permite descargar sin iniciar sesión.

Abrir el APK en Android y aceptar la instalación para ese origen cuando el sistema lo solicite. El APK incluye el código de Bajario y funciona sin Expo Go ni ordenador encendido. Registrar jornadas funciona localmente; mapas y previsiones requieren conexión. La compilación actual cubre Android ARM64.

La compilación Release usa por ahora la firma de pruebas del proyecto Expo (no hay claves de producción configuradas). Sirve para instalación privada, no se presenta como distribución de Google Play. Antes de publicar en una tienda debe configurarse y custodiarse una clave de producción. Un cambio de firma puede impedir actualizar sobre un APK anterior: hacer copia JSON y conservar fotos antes de cualquier reinstalación. Los datos de Expo Go no se transfieren solos a esta app; importar una copia JSON y conservar fotografías aparte.

No desinstalar una versión con datos sin copia. Si Android rechaza la actualización por firma distinta, resolver la firma o preparar primero una migración; no borrar datos para sortear el error.

## iPhone — pendiente de Apple Developer

El usuario confirma que no dispone de Apple Developer. No hay IPA distribuible ni enlace de TestFlight. No se ha contratado ningún servicio. Una APK Android no funciona en iPhone y los bundles Hermes no son un instalador iOS.

Se incluye `eas.json` preparado para distribución interna (`preview`, dispositivos registrados) y para TestFlight/App Store (`production`). Esto no implica que se hayan generado certificados, compilado o publicado iOS. `.easignore` excluye bases locales, herramientas, temporales y credenciales del archivo enviado a Expo.

Cuando exista una membresía Apple Developer activa y se autorice su uso, desde la carpeta del proyecto con Node/npm instalados:

```powershell
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform ios --profile production --latest
```

El proceso requiere vincular el proyecto correcto de Expo, iniciar sesión de Apple interactivamente, seleccionar el equipo, crear o usar certificados/perfiles, y configurar la app en App Store Connect. Nunca guardar contraseñas ni certificados en Git. La disponibilidad del plan gratuito de compilación se revisa antes de iniciar; no se aceptan compras automáticamente. TestFlight puede requerir revisión de Apple para probadores externos.

Por ahora se puede seguir probando en Expo Go con Metro. También existe instalación personal con Xcode en un Mac y cuenta Apple gratuita, con limitaciones de firma; no equivale a una descarga distribuible y no se ha configurado aquí (equipo Windows).

Fuentes oficiales: https://docs.expo.dev/build/setup/ y https://docs.expo.dev/build/internal-distribution/.
