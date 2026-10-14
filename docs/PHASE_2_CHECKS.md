# Comprobación de fase 2 — 14/10/2026

## Alcance y evidencia

Se prueban las funciones reales `saveSpot`, `listSpots`, `deleteSpot`, `parseSpot` y `filterSpots`. SQLite se ejecuta en Node sobre archivos temporales aislados; no se escriben fixtures en la base de datos personal del emulador. La aprobación previa del usuario cubre mapa y guardado en el emulador, sin presuponer otros casos.

## Casos automatizados aprobados

- Alta de 20 olas con IDs distintos, privacidad activa, coordenadas y valores desconocidos NULL.
- Cierre y reapertura del archivo SQLite; migración repetida sin pérdida; `integrity_check` correcto y ninguna infracción de claves foráneas.
- Edición de nombre, descripción, coordenadas, punto marino y favorito; conservación del ID y fecha de creación. Eliminar favorito y vaciar punto marino.
- Nombres con comillas y texto SQL tratados como datos, sin ejecutar instrucciones.
- Rechazo de IDs duplicados, nombres vacíos, coordenadas fuera de rango y punto marino incompleto. Los intentos inválidos conservan el registro anterior.
- Rechazo de edición de una ola ya eliminada, sin recrearla.
- Contador y última jornada correctos. Editar una ola no modifica sus jornadas.
- Borrado de una ola con cascada a jornadas, swells y perfiles; conservación de otra ola y todos sus datos.
- Un fallo inducido durante el borrado revierte la operación y no entrega fotos para limpiar.
- Conversión de coma decimal, coordenadas cero y límites WGS84; rechazo de datos incompletos, NaN, infinito y texto inválido.
- Búsqueda insensible a mayúsculas y tildes, espacios exteriores, favoritos, con/sin registros, orden alfabético/actividad y ausencia de coincidencias. La búsqueda no modifica el array original.
- Puente de mapa: rechazo de coordenadas malformadas, escape de nombres y cartografía OSM con atribución y Leaflet local.

## Correcciones aplicadas

Resultado del conjunto: `scripts/dev.ps1 check` termina con 22 pruebas, TypeScript y lint aprobados. `scripts/dev.ps1 export` genera correctamente Android e iOS. La petición del bundle de desarrollo Android termina sin error; el proceso de Expo Go está activo y la consulta reciente de errores ReactNativeJS no devuelve entradas. No se interpreta este diagnóstico como validación visual.

- Separados INSERT y UPDATE: una edición obsoleta ya no recrea una ola eliminada y un ID duplicado no sobrescribe otra ola.
- Bloqueo inmediato de guardados repetidos, edición de campos y navegación mientras SQLite guarda; se conserva la confirmación de cambios sin guardar.
- Lectura de referencias fotográficas y borrado en una transacción exclusiva. La limpieza de archivos queda fuera de la transacción y se ejecuta solo tras su éxito.
- La búsqueda ignora tildes y espacios exteriores; orden estable cuando hay empates.

## Límites de la comprobación

El control de la interfaz nativa del emulador no está disponible en este entorno. ADB permite comprobar conexión, proceso, arranque y logs; eso no equivale a pulsar controles o inspeccionar pantallas. Los tests de SQLite de Node no demuestran por sí solos el comportamiento de expo-sqlite en Android/iOS.

Quedan pendientes de prueba directa: selección/arrastre/pulsación larga en WebView, denegación de ubicación, GPS no disponible, confirmaciones mediante Atrás/gesto, teclado, texto grande y modo avión. El usuario ya aprobó mapa y guardado; no se solicita repetirlos como condición para entregar estas correcciones. Foto de portada de ola sigue fuera de lo implementado; las jornadas admiten foto.
