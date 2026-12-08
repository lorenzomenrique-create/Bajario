# Bajario

Versión 0.2.1 publicada (08/12/2026): corrección de los gestos del mapa dentro del formulario en Android. Firma compatible con el APK 0.2.0 publicado y descarga verificada; los gestos requieren confirmación en teléfono.

El diario de tus olas. Aplicación móvil React Native + Expo, privada y con almacenamiento local SQLite.

## Instalación móvil

Android: [descargar APK independiente 0.2.1](https://github.com/lorenzomenrique-create/Bajario/releases/download/v0.2.1/bajario-0.2.1-android.apk), compilado y publicado; SHA-256 comprobado. Instalar como actualización sin desinstalar. iPhone: configuración preparada, distribución pendiente de Apple Developer; de momento Expo Go. [Pasos y límites](docs/MOBILE_INSTALL.md).

## Previsiones: fase 6 iniciada

Fase 5 aceptada por el usuario. En **Hoy → Comparar mis olas** puedes ordenarlas por su mejor afinidad del periodo, con colores y hora recomendada. La ficha de la ola ofrece **Hoy / Mañana / Esta semana**, consulta de oleaje y viento con un solo botón y afinidad 0–100 respecto al diario y perfiles. Muestra la mejor hora y los motivos; es un baremo orientativo, no una probabilidad. Consultar envía la ubicación a Open-Meteo; los registros se comparan localmente. Requiere Internet y no conserva previsiones al salir. [Baremo, privacidad y pendientes](docs/FORECASTS.md).

## Estado de esta entrega

Primera fase implementada: navegación Hoy / Mapa / Mis olas, ajustes de tema persistentes, Sora y Manrope, componentes del manual y esquema SQLite versionado. Incluye además creación, edición, eliminación, favoritos, foto de portada opcional, perfiles de rompiente (`BreakProfile`), búsqueda y filtros de olas; mapa interactivo, coordenadas manuales y punto marino independiente.

La fase 3 añade jornadas independientes por ola: calidad, oleaje, componentes de swell, viento, marea, procedencia, notas y una foto local opcional. Permite consultar el historial, filtrar, editar y borrar registros; Hoy muestra las últimas jornadas.

La fase 4 añade copias JSON versionadas, restauración con resolución de conflictos y exportación GeoJSON desde Ajustes. **Las copias no incluyen fotografías.**

**Fase 5 aceptada por el usuario; fase 6 en curso.** Hay una primera consulta marina voluntaria. No hay datos ficticios en producción. Las comprobaciones nativas específicas no documentadas siguen pendientes.

## Probar el registro de condiciones

En **Mis olas → una ola → Registrar condiciones**, completa fecha/hora de Canarias y calidad; el resto es opcional. Abre las secciones de viento, marea, swells o notas/foto cuando las necesites. Guarda dos jornadas diferentes, consulta el historial y edita o elimina una: la otra debe conservarse. Cierra y vuelve a abrir Bajario para comprobar persistencia. No borres los datos de Expo Go ni lo desinstales.

La foto se elige de la galería y se copia al almacenamiento privado al guardar; no se sube a ningún servidor. La foto original permanece en tu galería. Conserva las fotos por separado: el JSON solo respalda los datos estructurados.

## Copias y restauración

En **Ajustes → Crear copia JSON**, confirma el aviso y pulsa **Guardar en una carpeta** para conservar el archivo fuera de Bajario. También puedes abrir el menú de compartir, tras otro aviso de privacidad. Crear una copia interna no protege frente a desinstalar.

**Seleccionar copia JSON** valida el archivo y muestra un resumen antes de restaurar. Por defecto se conservan los registros locales con el mismo ID; puedes elegir actualizarlos explícitamente. No se eliminan otras olas o jornadas. GeoJSON exporta las ubicaciones para herramientas cartográficas, pero no restaura el diario. Consulta [formato, límites y pruebas](docs/BACKUPS.md).

## Instalación y diagnóstico rápido (Windows, macOS y Linux)

Requisitos base: **Node.js LTS 24.x** (mínimo `>=22.5.0` por `node:sqlite`) con `npm` desde [nodejs.org](https://nodejs.org/) y Git.

Desde la carpeta del repositorio, instala las dependencias y comprueba el estado del equipo:

**En Windows (PowerShell):**
```powershell
.\scripts\setup-windows.ps1
```
*(O paso a paso con `.\scripts\dev.ps1 install`, `.\scripts\dev.ps1 doctor` y `.\scripts\dev.ps1 check`).*

**En macOS, Linux o WSL:**
```bash
./scripts/dev.sh install
./scripts/dev.sh doctor
./scripts/dev.sh check
```

También puedes usar directamente los scripts estándar de `npm` en cualquier sistema operativo (o `.\scripts\open-bajario.cmd` en Windows si PowerShell restringe la ejecución de `.ps1`):
```bash
npm ci
npm run doctor
npm run check
```

## Ver Bajario en el ordenador (Emulador o móvil por USB)

Si dispones del SDK de Android (ya sea portable en `.tools/` o instalado con Android Studio en las rutas estándar de Windows, macOS o Linux):

**En Windows (PowerShell o CMD):**
```powershell
.\scripts\open-android.ps1
# O sin depender de ExecutionPolicy:
.\scripts\open-bajario.cmd
```
*(Opciones útiles: `-ColdBoot` para arranque en frío sin snapshot, `-Emulator` para forzar el emulador si también hay un móvil por USB, `-Stop` para detener Metro en segundo plano).*

**En macOS, Linux o cualquier terminal con npm:**
```bash
npm run android:open
```
*(En macOS con Xcode Simulator puedes abrir el simulador de iOS ejecutando `npm run ios:open`).*

## Compilar APK independiente en local (Android sin servidor Metro)

Si tienes el SDK de Android y un JDK (17 o 21) instalados localmente, puedes generar un APK autónomo (sin contratar servicios en la nube ni EAS) para instalarlo en tu teléfono y usar Bajario en la costa sin ordenador:

```powershell
# En Windows:
.\scripts\dev.ps1 apk

# En macOS / Linux / npm (añade -- --install para instalarlo directamente por USB):
npm run android:apk
```
El archivo resultante se guarda en `dist/bajario-0.1.0-release.apk`.

## Compilar escritorio (`.exe`, `.dmg`, `.AppImage`)

La misma base de código se puede empaquetar como aplicación de escritorio con Electron. **Esta parte está implementada pero todavía no se ha compilado ni validado**: no la consideres instalada hasta que pruebes el resultado.

```bash
npm run desktop:dev      # compila dist-web y abre Electron en local
npm run desktop:build    # genera los instaladores en dist-desktop/
```

En Windows: `.\scripts\dev.ps1 desktop` o `.\scripts\dev.ps1 desktop:build`.

Qué falta, qué cambia respecto al móvil y por qué el shell escucha en `127.0.0.1` están explicados en [docs/DESKTOP.md](docs/DESKTOP.md).

El lanzador realiza automáticamente:
1. Detecta si tienes un **teléfono Android conectado por cable USB** (con depuración USB activa) o arranca tu **emulador Android** (usando `Bajario_API_35` o el primer AVD configurado en tu sistema).
2. Comprueba si **Expo Go (SDK 57)** está instalado en el dispositivo; si falta, descarga e instala automáticamente el APK oficial compatible.
3. Inicia Metro en `127.0.0.1:8081` y redirige el puerto por `adb reverse` sin depender de la Wi-Fi ni del cortafuegos de Windows.

Consulta [los detalles del emulador y SDK](docs/ANDROID_EMULATOR.md).

## Abrir en tu teléfono por Wi-Fi (Android / iPhone)

1. Instala **Expo Go compatible con SDK 57** desde [la página oficial](https://expo.dev/go).
2. Conecta móvil y ordenador a la misma Wi-Fi de confianza (evita redes públicas o con aislamiento de clientes).
3. Inicia el servidor de desarrollo:

**En Windows (PowerShell):**
```powershell
.\scripts\dev.ps1 start
```

**En macOS / Linux:**
```bash
./scripts/dev.sh start
```

4. El script detecta automáticamente tu IP LAN real (ignorando adaptadores virtuales de WSL, Hyper-V, Docker o VPN en Windows). Escanea el QR desde Expo Go (Android) o la Cámara (iPhone).
5. Si en Windows el teléfono no conecta por Wi-Fi, comprueba que la red Wi-Fi esté configurada como **Red privada** en Windows o conecta el teléfono Android por cable USB y ejecuta `.\scripts\open-android.ps1`.

## Verificaciones

La batería de fase 2 verifica el repositorio real de olas, persistencia de 20 entradas, favoritos, filtros y borrado sin afectar a otras olas. Consulta [el alcance y los casos pendientes](docs/PHASE_2_CHECKS.md). Los datos de prueba se mantienen separados de tus olas.

```powershell
.\scripts\dev.ps1 check
.\scripts\dev.ps1 export
```

`check` ejecuta TypeScript estricto, ESLint y pruebas de Node. `export` genera los bundles Hermes Android/iOS en `dist`; **no genera un APK ni demuestra ejecución en un teléfono**. Las pruebas SQLite usan el motor real de Node en archivos temporales, no un mock, pero no sustituyen la validación de `expo-sqlite` en Android/iOS.

El mapa usa OpenStreetMap con Leaflet, sin claves de Google. Requiere conexión para cargar la cartografía. El APK autónomo se genera con `npm run android:apk` o desde la Release de GitHub; no se ha contratado EAS. El código y su historial están respaldados en el [repositorio público de GitHub](https://github.com/lorenzomenrique-create/Bajario); esto no instala la aplicación en un iPhone ni respalda las olas o fotografías guardadas en el dispositivo.

## Documentación

- [Arquitectura](ARCHITECTURE.md)
- [Sistema de diseño](DESIGN_SYSTEM.md)
- [Fases y pendientes](ROADMAP.md)
- [Verificación y prueba en móvil](docs/VERIFICATION.md)
- [Escritorio (instaladores)](docs/DESKTOP.md)
- [Entorno y dependencias](docs/ENVIRONMENT.md)
- [Mapas y privacidad](docs/MAPS.md)
- [Auditoría de seguridad](docs/DEPENDENCY_AUDIT.md)
- [Registro de cambios](CHANGELOG.md)

Antes de desinstalar Expo Go o borrar sus datos, guarda y comprueba una copia JSON fuera de la aplicación. Conserva las fotografías por separado: no están incluidas en el archivo.

### Formulario de condiciones simplificado

Calidad con botones de color; altura, periodo y energía con mínimo/máximo opcional; 16 rumbos de procedencia y categorías de velocidad de viento. Swells adicionales al final. Se retiran del formulario proveedor de energía, rachas y datum, conservando sus valores antiguos. Esquema SQLite y copias JSON v2 con importación de copias v1. Tras actualizar, recarga por completo Expo Go para aplicar la migración.

La navegación inferior usa «+ Añadir» para el mapa de creación. La ficha muestra un mapa pequeño de la rompiente y foto solo si existe; los rangos se introducen en dos cajas en una fila y la calidad usa colores pastel.
