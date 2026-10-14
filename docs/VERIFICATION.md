# Verificación de la entrega 0.1.0

## Ejecutado

Actualización OSM: 11 pruebas, TypeScript y lint aprobados. La misma página Leaflet que utiliza el WebView muestra las islas Canarias y la atribución en la comprobación visual de navegador. Esto no sustituye la validación de gestos y navegación del WebView en Android/iOS.

Tras instalar WebView, el Metro que ya estaba abierto devolvió HTTP 500 con `UnableToResolveError`. Se reinició con `expo start --localhost --port 8081 --clear`: la solicitud del bundle Android terminó correctamente (3508 módulos) y se reabrió Expo Go en el emulador, conservando sus datos. Instalar dependencias puede requerir reiniciar Metro; recargar la pantalla por sí solo no limpia esa caché.

- `scripts/dev.ps1 check`: TypeScript sin errores, ESLint sin errores ni avisos, 11 pruebas aprobadas tras incorporar OpenStreetMap.
- `expo-doctor`: 21/21 controles aprobados.
- `expo install --check` en modo offline: versiones coherentes con el SDK instalado (la herramienta advierte que la comprobación offline es limitada).
- `expo export --platform android --platform ios`: bundles Hermes generados correctamente para ambas plataformas. El primer intento falló al escribir un temporal dentro del aislamiento; el reintento autorizado terminó correctamente.
- `npm ls --depth=0`: árbol de dependencias directas válido.
- `npm audit`: avisos pendientes documentados en DEPENDENCY_AUDIT.md.

Las pruebas cubren migración repetible y rechazo de esquema futuro, 20 olas persistidas tras cerrar/reabrir SQLite, alta/modificación/borrado de datos, registros independientes, claves foráneas y cascadas, coordenadas y punto marino, privacidad, decimales españoles, valores ausentes, periodos, direcciones circulares y horario estacional de Canarias.

## Pendiente en dispositivo

La entrega inicial no se había ejecutado en dispositivo. En la preparación posterior se arrancó un emulador Pixel 7 con Android 15 / API 35 y Expo Go 57.0.9; ADB confirmó la actividad de Expo y el registro de React Native confirmó la ejecución de Bajario. El control visual de Codex no obtuvo permiso para inspeccionar la ventana del emulador, por lo que no se considera validada la interfaz ni los flujos completos. iOS y el teléfono físico siguen pendientes. Completar y anotar dispositivo/versiones:

1. Abrir Expo Go, recorrer Hoy/Mapa/Mis olas/Ajustes y volver con Atrás y gesto nativo.
2. Crear 20 olas; editar una, marcar favoritas, buscar y filtrar. Cerrar la aplicación y reabrir: conservar todas.
3. Seleccionar punto mediante pulsación larga, ajustar marcador, editar coordenadas negativas con coma decimal y rechazar coordenadas fuera de rango.
4. Cambiar claro/oscuro/sistema, reiniciar y comprobar preferencia persistente.
5. Denegar ubicación: poder seguir creando puntos manualmente. Cancelar cambios con Atrás y comprobar aviso.
6. Abrir una vez con conexión y probar biblioteca/edición en modo avión. La disponibilidad offline de Expo Go depende también de su caché de desarrollo; validar finalmente en APK independiente.
7. Probar 320–360 dp, texto 200 %, TalkBack/VoiceOver, teclado, orientación y zonas seguras.
8. Eliminar una ola con confirmación y comprobar que las demás permanecen.

La fase de observaciones y copias requiere su propia batería antes de considerar terminado el MVP. Los tests SQL actuales no equivalen a haber probado formularios de condiciones que todavía no existen.
