# Mapas y privacidad

El mapa utiliza Leaflet 1.9.4 dentro de react-native-webview 13.16.1, compatible con Expo Go. El resto de Bajario conserva su interfaz React Native y almacenamiento SQLite. Leaflet y sus estilos se incluyen localmente, sin CDN. Su licencia está en `docs/licenses/Leaflet.txt`.

La cartografía procede de https://tile.openstreetmap.org/{z}/{x}/{y}.png y muestra la atribución a OpenStreetMap. No necesita claves de Google ni cuentas de pago. El servicio público de teselas tiene capacidad limitada y no ofrece garantía de disponibilidad; antes de una distribución amplia habrá que revisar su política y capacidad. Se usa caché HTTP y un identificador Bajario en el agente de usuario.

Los puntos se guardan en SQLite. No se mandan a un backend de Bajario. El proveedor cartográfico recibe las solicitudes de cartografía necesarias para el área visible; privacidad local de los registros no significa ausencia total de tráfico del mapa. La posición actual se pide solo con el botón correspondiente. No hay geolocalización en segundo plano.

No se implementan teselas offline ni descargas masivas. Sin conexión siguen disponibles las coordenadas y edición manual en la biblioteca, aunque el fondo del mapa no cargue.

Fuentes oficiales consultadas el 14/10/2026:

- https://operations.osmfoundation.org/policies/tiles/
- https://leafletjs.com/reference.html
- https://docs.expo.dev/versions/latest/sdk/webview/
