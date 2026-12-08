# Cambios

## 0.2.1 — Publicada — 2026-12-08

- Mapa Android: activada la protección frente a la interceptación de gestos del ScrollView padre para permitir arrastre y zoom con dos dedos dentro del formulario. APK publicado; pendiente confirmar los gestos en teléfono.
- Versión 0.2.1 y Android versionCode 3 para actualizar la instalación anterior; se mantiene el identificador de aplicación.
- Compilación, firma compatible con 0.2.0 y SHA-256 comprobados. CI Windows/Linux y exportaciones Android/iOS aprobados.

## 0.2.0 — Preparación de distribución móvil — 2026-10-20

- Retirado el texto bajo Comparar mis olas.
- Versión móvil 0.2.0, Android versionCode 2 e iOS buildNumber 2.
- Perfiles EAS de distribución interna y tiendas; exclusión de datos locales y credenciales.
- APK Android por GitHub Releases. iOS pendiente de membresía Apple Developer, no disponible para descargar.


## Comparador de olas y viento suave — 2026-10-20

- Velocidad de viento con tolerancia gradual: 14 km/h frente a calma da 84/100 en ese factor.
- Tarjetas horarias, resumen y ranking coloreados por afinidad, con variantes claras/oscuras y valor numérico.
- Atrás conserva flecha y elimina el texto de la ruta anterior.
- Hoy incorpora Comparar mis olas, selección de periodo, mejor hora, orden descendente, progreso y detención. Consultas de dos olas a la vez y fallos independientes.


## Afinidad y periodos — 2026-10-20

- Consulta directa con botón principal, tarjeta destacada y atribución discreta sin botón de fuente.
- Hoy, Mañana y Esta semana (próximos siete días) en Atlantic/Canary; mejor hora del periodo.
- Viento a 10 m unido por UTC; fallo del viento conserva oleaje con cobertura limitada.
- Baremo local 0–100 de afinidad frente a registros/perfiles: dirección circular, rangos y jornadas desfavorables. Desglose visible y sin probabilidad estadística inventada.


## Previsión desde la ola — 2026-10-20

- Consulta con la posición guardada de la ola y confirmación de envío; retiradas cajas de coordenadas.
- Selección marina de Open-Meteo y distancia al punto devuelto. Aviso cuando no hay alturas disponibles.
- Cambio de ubicación de la ola reinicia el panel para evitar resultados de la posición anterior.


## Inicio de previsiones — 2026-10-20

- Retirado el texto explicativo debajo de Oleaje principal.
- Registrada la aceptación del usuario de fase 5.
- Primera consulta Open-Meteo de 48 horas, con consentimiento sobre un punto marino introducido expresamente, límites de tiempo, errores y valores ausentes.
- Resultados en memoria separados del diario; sin cambios en SQLite ni nuevas dependencias.


## Presentación de olas y condiciones — 2026-10-20

- Nombres de olas con Sora en negrita y jerarquía moderada; colores pastel en calidad.
- Rangos con dos cajas horizontales separadas por «entre», conservando etiquetas accesibles.
- Ficha con mapa pequeño del punto, sin coordenadas escritas, y fotografía solo si existe.
- Pestaña del mapa renombrada «Añadir» con icono +.


## Guardado tras actualización — 2026-10-20

- Comprobación de esquema antes de guardar condiciones para recuperar actualizaciones de desarrollo pendientes sin descartar el formulario.
- Aviso nativo de errores de guardado y cierre del teclado; prueba de regresión con SQLite v1.

## Formulario de condiciones — 2026-10-20

- Calidad con color, rangos de altura/periodo/energía, selector de 16 rumbos y categorías de viento.
- Swells adicionales plegados al final; retirados del formulario proveedor de energía, rachas y datum.
- Migración SQLite v2 preserva registros previos; copias v2 con lectura de v1 y validación de rangos.
- Historial y detalle muestran los rangos y categorías sin inventar valores medios.


## Integración local — 2026-10-20

- Incorporados siete commits de David7ce hasta 53484a1, con referencia de respaldo local de la versión anterior.
- Dependencias instaladas; 38 pruebas, TypeScript, lint y exportación Android/iOS aprobados en este ordenador.
- Límites y avisos de dependencias registrados en docs/VERIFICATION.md.

## Escritorio (`.exe`/`.dmg`/`.AppImage`) y arreglo del workflow de APK — 2026-10-16

- Añadida salida de escritorio sobre la misma base React Native + Expo: `metro.config.js` habilita el asset `.wasm` que necesita `expo-sqlite` en web, se instalan `react-native-web` y `react-dom`, y `npm run desktop:export` genera `dist-web/` (bundle de 3,8 MB con el WASM de SQLite de 621 KB y su worker de 133 KB).
- Sustituido el mapa de escritorio por Leaflet inyectado en el DOM (`src/components/map/OsmMap.web.tsx`) reutilizando el mismo `leafletBundle.ts` local, con los mismos marcadores, arrastre, selección y pulsación larga. `react-native-webview` no tiene implementación web y mostraba *«does not support this platform»*.
- Añadido el componente `PhotoImage` (`.tsx` nativo y `.web.tsx`) para resolver las fotos desde `photoUri` en móvil y desde IndexedDB en escritorio, con `photos.web.ts` y `webStorage.ts`. Las copias JSON siguen excluyendo fotografías.
- Añadido `backupFiles.web.ts`: guardado y selección de copias con los diálogos nativos de Electron y, fuera de Electron, descarga/`<input type=file>` del navegador.
- Añadido el shell de Electron: `electron/main.cjs` sirve `dist-web` desde un servidor HTTP exclusivamente en `127.0.0.1` (contexto seguro, imprescindible para OPFS) y bloquea navegación externa; `electron/preload.cjs` expone únicamente los diálogos de guardar/abrir texto. `electron-builder.yml` define NSIS para Windows, DMG/ZIP sin firmar para macOS y AppImage/DEB para Linux.
- Nuevos scripts `desktop:export`, `desktop:run`, `desktop:dev`, `desktop:build` y tareas `desktop`/`desktop:build` en `scripts/dev.ps1` y `scripts/dev.sh`. Documentación y estado honesto en `docs/DESKTOP.md`, `README.md` y `ROADMAP.md`.
- `electron@44` y `electron-builder@26` pasan a `devDependencies` (~180 MB más en `npm ci`); los workflows exportan `ELECTRON_SKIP_BINARY_DOWNLOAD=1` porque ningún job de CI ejecuta Electron. `npm audit` sube de 30 a 38 avisos sin ejecutar `npm audit fix --force`. **Los instaladores aún no se han generado ni probado.**
- Corregido el fallo del workflow de APK: `android-actions/setup-android@v3` ejecutaba `sdkmanager tools`, paquete eliminado de los cmdline-tools 16.0, y terminaba con código de salida 1. Se sube a `@v4`, que lo omite explícitamente.
- Actualizadas las acciones de GitHub a versiones con Node 24 para eliminar los avisos de deprecación (`checkout@v5`, `setup-node@v5`, `setup-java@v5`, `cache@v5`, `upload-artifact@v6`, `action-gh-release@v3`, `setup-android@v4`) y fijado `ubuntu-24.04` antes de la migración automática de `ubuntu-latest` a Ubuntu 26.

## Mejora de instalación, portada de olas y CI/CD Release — 2026-10-16

- Añadida gestión completa de perfiles de rompiente (`BreakProfile`) en `src/data/profiles.ts` y `src/features/spots/ProfileSection.tsx` dentro de la ficha de cada ola, con validaciones y pruebas (`tests/profiles.test.ts`, 38 pruebas en total).
- Añadidos indicadores de fotografía adjunta y vista previa de notas en las tarjetas de jornadas (`ObservationCard`).
- Añadida fotografía de portada opcional para las olas (`SpotForm`, detalle de ola y `SpotCard`), con almacenamiento privado y limpieza al reemplazar o eliminar.
- Añadidos iconos y pantalla de arranque (`assets/icon.png`, `assets/adaptive-icon.png`, `assets/splash-icon.png`) con la identidad Atlántico cartográfico en `app.json`.
- Añadidos workflows de GitHub Actions: `.github/workflows/ci.yml` (verificación en Linux y Windows + exportación de bundles Hermes) y `.github/workflows/release.yml` (publicación inmediata de Release con bundles Hermes y compilación posterior del APK autónomo con soporte de keystore y `SHA256SUMS.txt`).
- Añadidos `scripts/env.mjs`, `scripts/doctor.mjs`, `scripts/open-android.mjs`, `scripts/open-ios.mjs`, `scripts/build-apk.mjs`, `scripts/setup-windows.ps1`, `scripts/open-bajario.cmd` y `scripts/dev.sh` para Windows, macOS, Linux y WSL.
- Detección automática híbrida de Android SDK, AVD y Java: prioriza `.tools/` si existe y usa las instalaciones estándar del sistema operativo como alternativa.
- Selección automática de IP LAN principal ignorando adaptadores virtuales (WSL, Hyper-V, Docker, VPN) al iniciar Metro en modo Wi-Fi.
- Lanzador Android mejorado con soporte para móviles reales por USB (`adb reverse`), detección dinámica de AVDs, arranque rápido con snapshot (`-ColdBoot` / `--cold` opcional), parada limpia (`-Stop` / `--stop`) y descarga automática del APK oficial de Expo Go SDK 57 si falta en `.tools/`.
- Generador local de APK autónomo (`npm run android:apk` / `.\scripts\dev.ps1 apk`) sin depender de servicios externos ni EAS.
- Eliminadas rutas locales fijas de `README.md` y forzados innecesarios de caché en `.npmrc`; añadido requisito `engines` (`node >=22.5.0`) y pruebas automatizadas de entorno (`tests/install.test.ts`).

## Repositorio privado — 2026-10-14

- Subido el código y el historial de Git a lorenzomenrique-create/Bajario, con visibilidad privada y autorización del usuario.
- Excluidos datos locales de la aplicación, fotografías, dependencias y herramientas de desarrollo.
- Verificada coincidencia del commit local y remoto; no se modifica código móvil.

## Fase 4 — Ajustes y copias — 2026-10-14

- JSON versionado de olas, jornadas, swells, perfiles y preferencias; fotos explícitamente excluidas.
- GeoJSON Point WGS84 y guardado mediante selector de carpetas o menú de compartir, con avisos de privacidad.
- Validación de estructura, versiones, tipos, UUID, fechas, rangos, límites y relaciones antes de importar.
- Resumen de IDs nuevos/existentes, conservar local por defecto o actualizar con confirmación; apariencia opcional.
- Restauración transaccional, rechazo de resumen obsoleto e identidades cruzadas, copia previa privada y conservación de fotos locales.
- Once nuevas pruebas de copia/restauración, preferencias y conflictos; 33 pruebas aprobadas en total.
- Añadidos expo-document-picker y expo-sharing compatibles con SDK 57. Selectores nativos pendientes de aceptación manual.

## Revisión de fase 2 — 2026-10-14

- Añadida batería sobre el repositorio real de olas: persistencia de 20 olas, edición/favoritos, filtros, integridad y borrado aislado con cascadas.
- Corregida recreación accidental de una ola eliminada desde una edición obsoleta; los IDs duplicados ya no sobrescriben.
- Protección frente a guardados repetidos, navegación y cambios de campos durante la escritura.
- Borrado y lectura de referencias fotográficas transaccionales; limpieza después del commit.
- Búsqueda tolerante a tildes/espacios exteriores y orden estable; 22 pruebas automatizadas en total.

## Fase 3 — Registro de condiciones — 2026-10-14

- Aprobación del usuario para guardado de olas y mapa en el emulador.
- Formulario nativo de jornadas con calidad, hora de Canarias, oleaje, hasta tres swells adicionales, viento, energía y proveedor, marea y datum, origen y notas.
- Foto opcional de galería copiada al almacenamiento privado; limpieza al reemplazar o borrar, sin tocar originales.
- Detalle, historial filtrable por calidad/fecha/marea/altura/periodo y carga incremental; últimas jornadas en Hoy.
- Edición/borrado independientes, confirmaciones y protección de cambios sin guardar.
- Pruebas de persistencia del repositorio, rollback, filtrado parametrizado, campos incompletos y cambios estacionales.
- Añadidos expo-image-picker y expo-file-system compatibles con SDK 57. No hay previsiones ni publicación.

## Fondo OpenStreetMap — 2026-10-14

- Sustituido Google/Apple Maps por Leaflet local con teselas OpenStreetMap en pestaña y formulario.
- Eliminada la dependencia react-native-maps y añadida react-native-webview compatible con Expo Go.
- Conservados marcadores privados, selección, pulsación larga, arrastre y coordenadas manuales.
- Atribución visible, caché HTTP, identificación Bajario y aviso de fallo del fondo.
- Añadidas pruebas del puente y escape de datos. La vista del componente se ha comprobado con cartografía cargada en navegador; la vista nativa sigue pendiente de confirmación visual.

## Preparación del emulador — 2026-10-14

- Preparado Android Studio Rabbit 1, SDK Android 35, Pixel 7 virtual y Expo Go 57.0.9 dentro de `.tools`.
- Verificada la aceleración WHPX sin cambiar la configuración de Windows.
- Añadidos `android-env.ps1` y `open-android.ps1` para abrir Bajario en el ordenador.
- Corregidas la resolución IPv6 de localhost y la detección de paquetes ausentes en PowerShell.
- Arranque técnico de Bajario en el emulador; inspección visual pendiente por falta de permiso del control de aplicaciones.

## 0.1.0 — 2026-10-14

- Creado proyecto móvil Expo 57 / React Native 0.86 / TypeScript estricto.
- Implementada navegación de tres pestañas y ajustes con temas persistentes.
- Añadidos tokens del PDF, Sora/Manrope locales y componentes compartidos.
- Añadida base SQLite con migración transaccional, claves foráneas y entidades separadas.
- Añadida gestión de olas: alta, edición, eliminación confirmada, favoritas, búsqueda, filtros, coordenadas WGS84 y punto marino opcional.
- Añadido mapa nativo centrado en Canarias, selección por pulsación larga, arrastre del marcador y ubicación bajo permiso contextual.
- Protegidos cambios sin guardar y errores de persistencia.
- Añadidas pruebas de validación, fechas, persistencia e integridad referencial.
- Resueltos npm ausente, lanzador Windows de npm, conflictos de pares React/Worklets y restricciones de escritura temporal de Hermes mediante la autorización del entorno.
- Documentadas funciones pendientes y avisos de seguridad indirectos, sin actualizaciones forzadas incompatibles.

Corrección de distribución (21/10/2026): publicación directa del APK en Releases para evitar que la cuota de artefactos de Actions bloquee la descarga.
