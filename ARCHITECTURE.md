# Arquitectura

## Capas

- `src/app`: rutas Expo Router y composición de pantallas. Tres pestañas y pantallas secundarias de ajustes, alta, ficha y edición.
- `src/components`: controles accesibles y tarjeta de ola.
- `src/design`: tokens semánticos y preferencia de tema, claro por defecto.
- `src/features/spots`: formulario y carga de biblioteca al recuperar el foco.
- `src/features/observations`: formulario, validación, selectores, tarjetas y carga de jornadas al recuperar el foco.
- `src/features/backups`: formato JSON versionado, validación estricta, GeoJSON y controles de copia/restauración.
- `src/data`: SQL de migración y repositorio parametrizado.
- `src/types`: entidades independientes Spot, Observation, SwellComponent y BreakProfile.
- `src/utils`: validaciones numéricas, direcciones y fechas.
- `src/services/forecast`: contratos y clientes Open-Meteo Marine/Weather, baremo local explicable y filtros de fecha canaria con consulta expresa; resultados solo en memoria, independientes de SQLite.
- `tests`: pruebas de dominio y SQLite real de Node.

Se utiliza `src/app` según el manual, manteniendo rutas y capas en una misma raíz. No hay estado global adicional: context para temas, hooks para datos y SQLite como fuente persistente.

## Persistencia

`bajario.db` se abre mediante SQLiteProvider. Se activan claves foráneas y WAL antes de una migración transaccional con `PRAGMA user_version`. Una base con versión superior provoca un error recuperable sin borrarla. El estado inicial está vacío.

Las observaciones son filas independientes con clave foránea al spot y fechas UTC. Los componentes de swell tienen orden único 1–3 por observación, conforme al modelo del PDF. Los perfiles ideales usan una tabla separada. La dirección de procedencia se expresa en grados; 360 se normaliza a 0. Los datos desconocidos son NULL.

El repositorio de olas utiliza INSERT/UPDATE parametrizado. El borrado de una ola requiere confirmación reforzada y elimina por cascada sus observaciones y componentes. El formulario protege navegación atrás y gestos con `usePreventRemove` de Expo Router.

Registro y swells se guardan en una transacción exclusiva mediante el repositorio parametrizado de observaciones. Editar una fila eliminada devuelve error, sin recrearla. Los filtros se ejecutan en SQL; se ordena por fecha UTC e ID y se carga el historial progresivamente. El esquema 2 incorpora rangos y categorías de viento mediante migración transaccional.

La foto opcional de una jornada se copia a `Paths.document/observation-photos` antes de guardar. SQLite conserva un nombre relativo para tolerar cambios de ruta del contenedor iOS. Si falla SQL, se elimina la nueva copia; tras guardar se elimina la foto reemplazada. Borrar un registro o una ola elimina las copias asociadas sin tocar originales de galería. Un cierre abrupto entre copia y commit, o un fallo de limpieza, puede dejar un archivo huérfano; no hay recolector automático aún. El JSON de fase 4 no incluye fotos ni rutas locales; las fotos existentes se conservan al actualizar durante una restauración.

`src/data/backups.ts` lee instantáneas consistentes y restaura todas las tablas dentro de una transacción exclusiva. Valida el token del estado revisado antes de escribir, rechaza IDs reasignados a otro padre y usa columnas SQL fijas. La política conservar añade IDs nuevos; actualizar reemplaza los campos coincidentes y el conjunto de swells de la jornada, sin borrar registros ajenos a la copia. Las preferencias se restauran solo si el usuario lo elige. `src/services/backupFiles.ts` gestiona archivos privados, selector del sistema y menú de compartir, sin envío automático. Se conserva una copia estructurada previa a la importación. Formato de copia y esquema se versionan separadamente; las copias actuales v2 admiten importar v1.

La entrada de fecha/hora se interpreta en Atlantic/Canary (2000–2099). Las horas inexistentes por cambio estacional se rechazan; las repetidas requieren elegir primera o segunda ocurrencia. Al editar sin cambiar la fecha se conserva el instante original, incluidos sus segundos. No se utilizan la zona ni el horario del ordenador para interpretar jornadas.

## Decisiones técnicas

Expo SDK 57 y sus versiones recomendadas de React / React Native. Los pares de React DOM, Worklets y Reanimated se fijaron para evitar que npm eligiera versiones más nuevas incompatibles. Expo Router 57 incluye sus primitivas de navegación: no se mezcla con otra versión independiente de React Navigation.

El mapa usa Leaflet 1.9.4 empaquetado localmente en un WebView compatible con Expo Go. Las teselas son OpenStreetMap; no requiere Google Maps ni claves. Solo el mapa utiliza HTML: pantallas, formularios y SQLite permanecen en React Native. El puente valida coordenadas y escapa los datos; los nombres se insertan con textContent. Véase `docs/MAPS.md`.

No se integran cuentas, analytics ni sincronización. La fase 6 incorpora una consulta marina voluntaria con la posición de la ola al pulsar Consultar, sin confirmación repetida por petición expresa del usuario; Open-Meteo selecciona una celda marina próxima. Véase docs/FORECASTS.md. No se guardan claves ni ubicaciones del usuario en el repositorio. No se afirma cifrado de SQLite: privacidad local no equivale a cifrado de datos en reposo.
