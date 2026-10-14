# Hoja de ruta

## Fase 0 — Preparación

Implementada y comprobada en Windows: manual leído (22 páginas), wireframes renderizados e inspeccionados, Node/Git detectados, npm local, proyecto Expo/TypeScript, dependencias y documentación. Metro y generación Hermes deben constar en `docs/VERIFICATION.md`. No hay APK independiente todavía.

## Fase 1 — Diseño y navegación

Implementada: temas, fuentes, Hoy/Mapa/Mis olas, ajustes, componentes y estados vacíos/carga/error. TypeScript, lint y bundles comprobados. Aceptación visual y navegación real pendientes en Android/iPhone.

## Fase 2 — Base de datos y olas

Adelantada: migración, repositorio, alta/edición/borrado, coordenadas, selección y arrastre en mapa, ubicación opcional, búsqueda, orden y filtros. Veinte olas persisten al reabrir SQLite en prueba automatizada. Pendientes: confirmar el mismo flujo en `expo-sqlite` del móvil y fotografía opcional.

## Fase 3 — Condiciones

Pendiente: formulario de observaciones, fecha/hora, cinco calidades, swells, viento, energía/proveedor, marea/datum, notas/fotos, detalle, historial, edición y borrado independiente. Entidades, restricciones e invariantes de SQLite preparadas. La pantalla Hoy incorporará observaciones recientes cuando exista este flujo.

## Fase 4 — Ajustes y copias

Tema persistente implementado. Pendientes: exportación JSON versionada, GeoJSON, importación transaccional validada, preservación de IDs, conflictos y aviso de coordenadas antes de compartir. Las fotos deberán declararse incluidas o excluidas expresamente.

## Fase 5 — Móvil real

Preparado y arrancado un Pixel 7 virtual con Android 15 / API 35 y Expo Go 57.0.9. El arranque de Bajario está confirmado mediante actividad Android y registros de React Native. Pendiente: validación visual, pruebas completas Android/iOS, reinicio con datos, navegación, permisos denegados, modo avión, accesibilidad, teclado, fotos, copias y APK de desarrollo. No se ha probado un teléfono físico.

## Fase 6 — Previsiones

Solo contratos tipados preparados. No iniciar Open-Meteo hasta completar y validar el MVP de registros. Los perfiles ideales nunca reemplazan a las observaciones; ningún score será presentado como probabilidad.
