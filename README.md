# Bajario

El diario de tus olas. Aplicación móvil React Native + Expo, privada y con almacenamiento local SQLite.

## Estado de esta entrega

Primera fase implementada: navegación Hoy / Mapa / Mis olas, ajustes de tema persistentes, Sora y Manrope, componentes del manual y esquema SQLite versionado. Incluye además creación, edición, eliminación, favoritos, búsqueda y filtros de olas; mapa interactivo, coordenadas manuales y punto marino independiente.

La fase 3 añade jornadas independientes por ola: calidad, oleaje, componentes de swell, viento, marea, procedencia, notas y una foto local opcional. Permite consultar el historial, filtrar, editar y borrar registros; Hoy muestra las últimas jornadas.

La fase 4 añade copias JSON versionadas, restauración con resolución de conflictos y exportación GeoJSON desde Ajustes. **Las copias no incluyen fotografías.**

**El MVP aún necesita validación completa en móvil.** La foto de portada de ola sigue pendiente. No hay previsiones ni datos ficticios.

## Probar el registro de condiciones

En **Mis olas → una ola → Registrar condiciones**, completa fecha/hora de Canarias y calidad; el resto es opcional. Abre las secciones de viento, marea, swells o notas/foto cuando las necesites. Guarda dos jornadas diferentes, consulta el historial y edita o elimina una: la otra debe conservarse. Cierra y vuelve a abrir Bajario para comprobar persistencia. No borres los datos de Expo Go ni lo desinstales.

La foto se elige de la galería y se copia al almacenamiento privado al guardar; no se sube a ningún servidor. La foto original permanece en tu galería. Conserva las fotos por separado: el JSON solo respalda los datos estructurados.

## Copias y restauración

En **Ajustes → Crear copia JSON**, confirma el aviso y pulsa **Guardar en una carpeta** para conservar el archivo fuera de Bajario. También puedes abrir el menú de compartir, tras otro aviso de privacidad. Crear una copia interna no protege frente a desinstalar.

**Seleccionar copia JSON** valida el archivo y muestra un resumen antes de restaurar. Por defecto se conservan los registros locales con el mismo ID; puedes elegir actualizarlos explícitamente. No se eliminan otras olas o jornadas. GeoJSON exporta las ubicaciones para herramientas cartográficas, pero no restaura el diario. Consulta [formato, límites y pruebas](docs/BACKUPS.md).

## Ver Bajario en el ordenador

Se ha preparado un emulador Android local. Desde PowerShell:

```powershell
cd C:\Users\kikeu\Documents\ChatGPT\Bajario
.\scripts\open-android.ps1
```

Abre un Pixel virtual y carga Bajario en Expo Go. Consulta [la instalación del emulador](docs/ANDROID_EMULATOR.md). Las herramientas se conservan en `.tools/` y no se incluyen en Git.

## Abrir en tu Android (teléfono real)

1. Instala **Expo Go compatible con SDK 57** desde [la página oficial](https://expo.dev/go). Si la tienda ofrece otra versión, utiliza la opción Android de esa página para SDK 57.
2. Conecta móvil y ordenador a la misma Wi-Fi de confianza.
3. Abre PowerShell y ejecuta:

```powershell
cd C:\Users\kikeu\Documents\ChatGPT\Bajario
.\scripts\dev.ps1 start
```

4. Mantén esa terminal abierta. Escanea el QR desde Expo Go. En iPhone, usa la cámara y una versión compatible de Expo Go.
5. Abre «Mis olas» → «Añadir ola», escribe el nombre y elige el punto. Guarda, vuelve al listado y cambia el tema desde el icono de ajustes.

El script utiliza Node y npm locales disponibles en este equipo. No requiere Android Studio. Si PowerShell bloquea scripts por la política de tu equipo, no cambies esa política: ejecuta el equivalente directamente:

```powershell
& "$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" node_modules/expo/bin/cli start --lan
```

No se ha modificado el cortafuegos. Si el QR no conecta, comprueba que la red no aísla sus dispositivos y que no estás usando una VPN. El teléfono necesita acceder al servidor Metro del ordenador (puerto 8081). Puedes introducir manualmente la URL `exp://IP-DEL-ORDENADOR:8081` mostrada por Expo. No uses redes públicas para desarrollo.

## Reconstruir en otro ordenador

Instala Node.js LTS **24.x** con npm desde [nodejs.org](https://nodejs.org/) y Git. Copia o clona este repositorio privado, abre una terminal en él y ejecuta:

```powershell
npm ci
npm run check
npm start
```

El archivo `package-lock.json` fija las versiones. En npm 12, los scripts de instalación opcionales pueden requerir revisión; esta entrega se ha comprobado sin habilitarlos globalmente. Si necesitas ejecutarlos para otra plataforma, revisa `npm install-scripts ls` antes de aprobar un paquete concreto.

## Verificaciones

La batería de fase 2 verifica el repositorio real de olas, persistencia de 20 entradas, favoritos, filtros y borrado sin afectar a otras olas. Consulta [el alcance y los casos pendientes](docs/PHASE_2_CHECKS.md). Los datos de prueba se mantienen separados de tus olas.

```powershell
.\scripts\dev.ps1 check
.\scripts\dev.ps1 export
```

`check` ejecuta TypeScript estricto, ESLint y pruebas de Node. `export` genera los bundles Hermes Android/iOS en `dist`; **no genera un APK ni demuestra ejecución en un teléfono**. Las pruebas SQLite usan el motor real de Node en archivos temporales, no un mock, pero no sustituyen la validación de `expo-sqlite` en Android/iOS.

El mapa usa OpenStreetMap con Leaflet, sin claves de Google. Requiere conexión para cargar la cartografía. Para instalar un APK independiente habrá que preparar una compilación nativa; esta entrega está orientada a Expo Go. No se ha contratado EAS. El código y su historial están respaldados en el [repositorio privado de GitHub](https://github.com/lorenzomenrique-create/Bajario); esto no instala la aplicación en un iPhone ni respalda las olas o fotografías guardadas en el dispositivo.

## Documentación

- [Arquitectura](ARCHITECTURE.md)
- [Sistema de diseño](DESIGN_SYSTEM.md)
- [Fases y pendientes](ROADMAP.md)
- [Verificación y prueba en móvil](docs/VERIFICATION.md)
- [Entorno y dependencias](docs/ENVIRONMENT.md)
- [Mapas y privacidad](docs/MAPS.md)
- [Auditoría de seguridad](docs/DEPENDENCY_AUDIT.md)
- [Registro de cambios](CHANGELOG.md)

Antes de desinstalar Expo Go o borrar sus datos, guarda y comprueba una copia JSON fuera de la aplicación. Conserva las fotografías por separado: no están incluidas en el archivo.
