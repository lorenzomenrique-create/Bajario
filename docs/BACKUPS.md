# Copias y restauración — fase 4

## Uso

En Ajustes, pulsa Crear copia JSON o Exportar olas GeoJSON y acepta el aviso de coordenadas privadas. El archivo se crea dentro de Bajario. Después pulsa Guardar en una carpeta para elegir un destino del sistema, o Compartir archivo para abrir el menú nativo. Crear el archivo interno no basta para conservarlo tras desinstalar. Cerrar el menú de compartir no demuestra que se haya enviado o guardado; comprueba el destino.

Para restaurar, pulsa Seleccionar copia JSON. Se valida el contenido antes de modificar SQLite, se muestra el número de IDs nuevos y existentes y se pide confirmación. Los IDs determinan duplicados: dos olas con el mismo nombre y distinto ID siguen siendo distintas.

- Conservar el local (predeterminado): mantiene las filas existentes y los swells de sus jornadas. Añade olas, jornadas y perfiles con IDs nuevos, incluidas nuevas jornadas para una ola ya guardada.
- Usar el de la copia: actualiza solo las filas con ID coincidente. Sustituye el conjunto de swells de cada jornada actualizada por el conjunto de la copia. Conserva las olas, jornadas y perfiles locales ausentes de la copia.
- Restaurar también la apariencia: opción independiente, desactivada inicialmente. Aplica la preferencia claro/oscuro/sistema guardada en la copia.

Los contadores de IDs de swells del resumen describen el archivo; con Conservar el local no se importan los componentes de jornadas ya existentes.

## Formato JSON 1

Cabecera: `format: bajario`, `formatVersion: 2`, `schemaVersion: 2`, `exportedAtUTC` en ISO UTC y `photos: {included: false, omittedCount: N}`. Arrays: `spots`, `observations`, `swells`, `profiles`, `settings`. Se conservan IDs UUID, unidades, valores NULL, fechas, relaciones y preferencia de tema. El formato de copia y el esquema de SQLite tienen versiones separadas, ambas son 2 actualmente. Se aceptan también copias 1/1: los máximos y la categoría de viento se completan con NULL. Las versiones anteriores de Bajario no pueden importar copias 2/2.

Se valida el tipo de cada campo, claves conocidas, IDs únicos, relaciones completas, coordenadas, fechas UTC reales, calidad, periodos, direcciones, marea, rangos de observaciones/swells, categorías de viento y rangos de perfiles. Se rechazan versiones desconocidas, archivos truncados y GeoJSON como entrada de restauración. Límite: 20 MiB UTF-8 y 100.000 filas estructuradas en total. Estos límites protegen la memoria del móvil; no limitan el diario almacenado.

La copia estructurada NO contiene archivos de fotos ni sus rutas locales: `photoUri` se exporta como NULL. En otro dispositivo las fotos deben volver a adjuntarse manualmente. Al actualizar un registro ya existente, su foto local se conserva. La importación no elimina archivos fotográficos. Los textos libres se conservan tal como fueron escritos: si escribiste una ruta o ubicación en una nota, también estará en el archivo.

## Seguridad de la operación

Se lee una instantánea consistente para exportar. La importación completa se ejecuta en una transacción exclusiva con consultas parametrizadas; cualquier fallo revierte todos los cambios. Se comprueba que los datos locales no hayan cambiado desde el resumen y que un ID existente no se asigne a otro padre. No se utiliza INSERT OR REPLACE, ni se borra el diario para restaurarlo.

Antes de cada intento de restauración confirmado se guarda `backups/before-import.json` en el directorio privado. La copia previa anterior se sustituye después de escribir el nuevo temporal. Si no se puede escribir, no se inicia la importación. Revisar copia previa de importación permite volver a cargarla usando el mismo resumen y políticas. No es un botón Deshacer: para recuperar valores anteriores hay que elegir Usar el de la copia y los registros nuevos añadidos por una importación anterior no se eliminan. Esta copia tampoco incluye fotografías ni sobrevive a desinstalar la aplicación.

Los archivos creados se guardan sin cifrar en el directorio privado `backups/`. No se envían automáticamente. Elegir una aplicación de destino puede enviar datos a terceros: por eso se repite el aviso antes de abrir el menú. El selector de documentos puede ofrecer proveedores en la nube del usuario; Bajario no configura ni contrata ninguno. Cancelar la selección no modifica el diario. Los archivos originales seleccionados no se borran; solo se limpia la copia temporal de caché que crea el selector.

## GeoJSON

FeatureCollection de geometrías Point WGS84 con coordenadas `[longitud, latitud]`. Cada feature conserva el ID de la ola, nombre, descripción, privacidad, favorito, punto marino y fechas. No incluye jornadas, swells, perfiles, preferencias ni fotos y no sirve para restaurar Bajario.

## Comprobaciones

Pruebas automatizadas sobre SQLite real de Node: exportación/restauración de todas las tablas y reapertura del archivo, valores nulos/cero, IDs y unidades, importación repetida sin duplicados, políticas conservar/actualizar, fotos locales conservadas, rechazo de identidades cruzadas, cambios después del resumen, rollback con fallo inducido, archivos inválidos y GeoJSON correcto. Los datos de prueba están aislados de los del usuario.

Pendiente en Android/iOS: crear JSON con diario real, guardar en carpeta, cancelar ambos selectores, revisar el archivo guardado, importar con Conservar el local y confirmar que no se duplican entradas; probar actualización y copia previa con datos de prueba, apariencia opcional, archivos corruptos, modo avión con destino local y menú de compartir. No enviar coordenadas reales a terceros para probar. La generación de bundles no valida estos selectores nativos.

Dependencias y fuentes: expo-document-picker ~57.0.3, expo-sharing ~57.0.23 y expo-file-system ~57.0.7, compatibles con SDK 57. Documentación oficial: https://docs.expo.dev/versions/v57.0.0/sdk/document-picker/ y https://docs.expo.dev/versions/v57.0.0/sdk/sharing/.
