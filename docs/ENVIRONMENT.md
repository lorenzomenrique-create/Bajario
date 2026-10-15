# Entorno — 14 octubre 2026

Windows 10.0.26200 (PowerShell). Herramientas detectadas: Node 24.19.0 incluido en el runtime de Codex, Git 2.55.0.windows.5, VS Code y winget. No se encontró npm en PATH ni adb. No se instaló Android Studio porque esta fase se prueba con Expo Go en teléfono.

Se descargó npm 12.2.0 del registro oficial a `.tools/package`, exclusivamente dentro del proyecto. `.tools/bin/npm.cmd` adapta el lanzador a esta distribución local. `scripts/dev.ps1` prepara PATH solo en su proceso. No se alteraron variables del sistema ni políticas de seguridad.

Dependencias principales instaladas: Expo 57.0.28, React 19.2.3, React Native 0.86.3, Expo Router 57.0.26, expo-sqlite 57.0.4, react-native-maps 1.27.2, TypeScript 6.0.3. Versiones exactas completas en package-lock.json. Fuentes Sora/Manrope y Lucide instaladas.

Las descargas requirieron permiso de red fuera del aislamiento. El compilador Hermes requirió permiso para escribir su temporal. No se instalaron herramientas globales, no se utilizó administrador y no se cambiaron protecciones.

El ordenador está preparado para desarrollo y generación de bundles. El usuario debe instalar Expo Go compatible con SDK 57 en su teléfono y realizar la prueba manual. Para un entorno independiente de Codex, instalar Node.js LTS 24 desde nodejs.org; después usar `npm ci`.

## Soporte multiplataforma y detección automática

Se han incorporado `scripts/env.mjs`, `scripts/doctor.mjs`, `scripts/open-android.mjs` y `scripts/dev.sh` junto a las mejoras en `scripts/dev.ps1`, `scripts/android-env.ps1` y `scripts/open-android.ps1`:

- **Prioridad híbrida (`.tools/` + sistema):** en Windows, macOS y Linux se utilizan primero las herramientas portables de `.tools/` si existen y, en su defecto, las rutas estándar del sistema operativo (`%LOCALAPPDATA%\Android\Sdk`, `~/Library/Android/sdk`, `~/Android/Sdk`, `JAVA_HOME` y ` ~/.android/avd`).
- **Diagnóstico (`npm run doctor`):** comprueba Node (`>=22.5.0`), `node:sqlite`, `node_modules`, bundle local de Leaflet, IP LAN real filtrando adaptadores virtuales (WSL/Hyper-V/Docker), estado del puerto 8081, SDK Android, AVDs y dispositivos conectados.
- **Lanzador Android universal (`npm run android:open` / `.\scripts\open-android.ps1`):** admite tanto teléfonos físicos por USB como cualquier AVD disponible, realiza arranque rápido por defecto (`--cold` opcional) y descarga automáticamente el APK oficial de Expo Go SDK 57 si no está en `.tools/expo-go-57.apk`.

