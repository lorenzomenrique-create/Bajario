# Mapas y privacidad

Se selecciona react-native-maps 1.27.2, versión incluida por Expo SDK 57, por su disponibilidad en Expo Go, marcadores, pulsaciones, selección y arrastre. Expo Maps figura como alpha en la documentación consultada y no es la alternativa elegida.

Android usa Google Maps; iOS, Apple Maps por defecto. La aplicación conserva las atribuciones nativas. Expo Go permite el desarrollo sin introducir claves propias. Una compilación Android independiente requiere configurar Google Maps SDK y su clave, revisar los requisitos de cuenta/facturación y sus condiciones vigentes antes de publicar. No se ha activado ninguna cuenta de pago ni se promete producción ilimitada gratuita.

Los puntos se guardan en SQLite. No se mandan a un backend de Bajario. El proveedor cartográfico recibe las solicitudes de cartografía necesarias para el área visible; privacidad local de los registros no significa ausencia total de tráfico del mapa. La posición actual se pide solo con el botón correspondiente. No hay geolocalización en segundo plano.

No se implementan teselas offline ni descargas masivas. Sin conexión siguen disponibles las coordenadas y edición manual en la biblioteca, aunque el fondo del mapa no cargue.

Fuentes oficiales consultadas el 14/10/2026:

- https://docs.expo.dev/versions/latest/sdk/map-view/
- https://docs.expo.dev/versions/latest/sdk/maps/
- https://expo.dev/go
