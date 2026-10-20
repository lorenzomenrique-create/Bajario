# Hoja de ruta

## Fase 0 — Preparación

Implementada y comprobada en Windows: manual leído (22 páginas), wireframes renderizados e inspeccionados, Node/Git detectados, npm local, proyecto Expo/TypeScript, dependencias y documentación. Metro y generación Hermes deben constar en `docs/VERIFICATION.md`. No hay APK independiente todavía.

## Fase 1 — Diseño y navegación

Implementada: temas, fuentes, Hoy/Mapa/Mis olas, ajustes, componentes y estados vacíos/carga/error. TypeScript, lint y bundles comprobados. Aceptación visual y navegación real pendientes en Android/iPhone.

## Fase 2 — Base de datos y olas

Implementada: migración, repositorio, alta/edición/borrado, coordenadas, selección y arrastre en mapa, ubicación opcional, fotografía de portada privada opcional, perfiles de rompiente independientes (`BreakProfile`), búsqueda, orden y filtros. Veinte olas persisten al reabrir SQLite en prueba automatizada. El usuario ha comprobado y aprobado el guardado de olas y el mapa en el emulador. Esto no afirma que haya ejecutado todos los casos del protocolo.

Revisión adicional de fase 2: pruebas del repositorio real y de filtros aprobadas; corregidos guardados simultáneos, ediciones obsoletas y atomicidad del borrado. Véase `docs/PHASE_2_CHECKS.md` para evidencia y límites de pruebas nativas.

## Fase 3 — Condiciones

Implementada: formulario de observaciones, fecha/hora de Canarias con almacenamiento UTC, cinco calidades, hasta tres swells adicionales, viento por categorías, rangos de altura/periodo/energía, dirección por rumbos, marea, notas y una foto local por jornada. Proveedor de energía, rachas y datum retirados del formulario; datos previos conservados. Detalle, historial por ola con filtros y carga incremental, edición/borrado independiente y últimas jornadas en Hoy. Escritura transaccional de registro y swells. Pruebas del repositorio real con SQLite de Node y validaciones aprobadas. Pendiente de aceptación manual del nuevo flujo en Android/iOS, especialmente galería, teclado, accesibilidad y persistencia de fotos.

## Fase 4 — Ajustes y copias

Implementada: tema persistente, JSON versionado de todas las tablas estructuradas, GeoJSON, validación estricta, resumen de importación, políticas conservar/actualizar por ID, transacción con rollback y copia previa privada. Guardado en carpeta elegida y menú de compartir con avisos de coordenadas. Fotos excluidas explícitamente y fotos locales existentes conservadas al restaurar. Pruebas de restauración, conflictos y archivos inválidos aprobadas. Pendiente: validación manual de selectores y guardado externo Android/iOS; véase `docs/BACKUPS.md`.

## Fase 5 — Móvil real

Preparado y arrancado un Pixel 7 virtual con Android 15 / API 35 y Expo Go 57.0.9. El arranque de Bajario está confirmado mediante actividad Android y registros de React Native. Pendiente: validación visual, pruebas completas Android/iOS, reinicio con datos, navegación, permisos denegados, modo avión, accesibilidad, teclado, fotos, copias y APK de desarrollo. El usuario está probando Bajario en un iPhone mediante Expo Go. Ha comunicado un fallo al guardar condiciones; se ha añadido recuperación de migración pendiente y avisos visibles, pero falta confirmar el guardado en ese dispositivo. Hay APK Android en GitHub; todavía no hay distribución independiente iOS.

## Fase 6 — Previsiones

Solo contratos tipados preparados. No iniciar Open-Meteo hasta completar y validar el MVP de registros. Los perfiles ideales nunca reemplazan a las observaciones; ningún score será presentado como probabilidad.

## Fase 7 — Escritorio (en curso)

Implementado pero **sin compilar ni validar**: salida web de Expo (`dist-web/`), mapa Leaflet en DOM sustituyendo al WebView, fotos en IndexedDB, copias JSON/GeoJSON mediante diálogo nativo de Electron, shell `electron/` con servidor de bucle local y configuración `electron-builder.yml` para `.exe`, `.dmg` y `AppImage`.

Pendiente antes de anunciar la instalación de escritorio: ejecutar `npm run desktop:build` en los tres sistemas, probar el paquete completo, añadir el job de GitHub Actions y decidir la firma de macOS. Detalle y límites en [`docs/DESKTOP.md`](docs/DESKTOP.md).
