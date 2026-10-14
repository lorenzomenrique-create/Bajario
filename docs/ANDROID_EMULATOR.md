# Bajario en el ordenador

## Instalación local

Se utiliza Android Studio Rabbit 1 (2026.2.1.8), distribución ZIP oficial, en `.tools/android-studio`. No modifica la instalación del sistema y aporta el JDK en `jbr`. El ZIP se verificó con el SHA-256 publicado por Google: `6e83e7ce3e0a76c4e8e78d98eb5ef538cbc9fb386c745bda425fc0bacb9de6d4`.

SDK en `.tools/android-sdk`, dispositivo virtual en `.tools/android-avd`. Las herramientas y las imágenes no se versionan en Git. La aceleración WHPX del equipo se ha comprobado disponible; no se cambiaron características de Windows, BIOS ni protecciones.

Google publica ahora Android CLI junto a las herramientas de línea de comandos. El wrapper `sdkmanager.bat` quedó obsoleto; para instalaciones nuevas se usa `android.exe --no-metrics --sdk=RUTA sdk install` con rutas de paquetes separadas por `/`.

Componentes preparados para el emulador: platform-tools, emulator, plataforma Android 35 e imagen Google APIs x86_64 de Android 15. Expo Go SDK 57 se obtiene mediante la URL oficial anunciada por la API de versiones de Expo.

## Abrir Bajario

En PowerShell, desde la carpeta Bajario:

```powershell
.\scripts\open-android.ps1
```

El lanzador abre `Bajario_API_35`, inicia Metro en el puerto 8081 si hace falta y abre Expo Go mediante `adb reverse`. El teléfono virtual accede al servidor por su conexión local de desarrollo; no hace falta usar la Wi-Fi ni modificar el cortafuegos.

El primer arranque puede tardar. Los registros están en `tmp/android/`. Cerrar la ventana del emulador no elimina sus datos. No borres `.tools/android-avd` si quieres conservar el diario almacenado en ese dispositivo virtual.

Android Studio está disponible en `.tools/android-studio/bin/studio64.exe`, pero no hace falta abrir su editor para usar el lanzador.

## Fuentes

- https://developer.android.com/studio
- https://developer.android.com/studio/run/emulator-commandline
- https://dl.google.com/android/repository/repository2-3.xml
- https://api.expo.dev/v2/versions/latest
