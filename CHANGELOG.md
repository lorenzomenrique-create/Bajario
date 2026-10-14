# Cambios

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
