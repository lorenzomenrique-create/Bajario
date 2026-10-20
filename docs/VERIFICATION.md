# Verificación de la entrega 0.1.0

## Ejecutado

Comparador y viento suave (20/10/2026): check aprobado con 62 pruebas, TypeScript y lint; exportación Android/iOS aprobada (5,7 MB / 5,3 MB). Se prueba viento 14 km/h frente a calma = 84/100 en velocidad, progresión del baremo, límites de colores, orden del ranking, ausencia de referencias, filtro temporal, aislamiento entre olas, concurrencia máxima de dos y cancelación. Fuente de tests: fixtures aislados. Pendiente en iPhone: ranking con varias olas reales, colores/contraste, detención, navegación y flecha atrás sin Tabs. La experiencia previa comunicada por el usuario no valida automáticamente esta interfaz nueva.

Afinidad y periodos (20/10/2026): el usuario confirma que la previsión anterior funciona en el móvil. Nueva entrega: consulta directa, viento horario, filtros Hoy/Mañana/siete días de Canarias y baremo explicable de afinidad. Check aprobado con 58 pruebas, TypeScript y lint. Exportación Android/iOS aprobada (5,6 MB / 5,3 MB). Pruebas nuevas: direcciones NE/NNE/NW y cruce del norte, degradación de magnitudes, rangos abiertos, falta de referencias, cobertura parcial, referencias desfavorables, duplicados, medianoche canaria, cambio horario, unión UTC del viento y fallo parcial/cancelación. Las pruebas de servicios usan fixtures, no datos personales. Pendientes validación visual del nuevo panel, consulta real de viento y calibración del baremo en iPhone. No se afirma probabilidad estadística ni validación de dispositivo por exportar bundles.

Inicio de fase 6 (20/10/2026): aceptación expresa de fase 5 comunicada por el usuario. Retirado texto bajo Oleaje principal. Consulta marina voluntaria implementada, sin copiar puntos del diario. Check aprobado: 48 pruebas, TypeScript y lint. Cuatro nuevas pruebas cubren NULL frente a cero, UTC, metadatos, unidades, respuestas incompletas, coordenadas inválidas, errores HTTP/red y propagación de señal de cancelación. Se usaron fixtures aislados: no se consultaron coordenadas del usuario ni se comprobó una respuesta real de Open-Meteo. Pendiente prueba del flujo, consentimiento y red en iPhone; protocolo en FORECASTS.md.

Presentación de olas (20/10/2026): títulos reforzados, calidad pastel, rangos en fila con etiquetas accesibles, mapa pequeño en ficha y pestaña «+ Añadir». `scripts/dev.ps1 check` aprobado: 44 pruebas, TypeScript y lint. Exportación Android/iOS aprobada (5,6 MB / 5,3 MB). Pendiente de inspección visual en iPhone: ancho de cajas con texto ampliado, nombres largos, selección de calidad, mapa con marcador y foto opcional. Esta comprobación no confirma la resolución del fallo de guardado comunicado por el usuario.

Guardado tras actualización (20/10/2026): reproducido en SQLite real el rechazo de una observación nueva sobre esquema v1, aunque se puedan crear olas. El formulario comprueba y aplica la migración pendiente antes de escribir, conservando el borrador; cierra el teclado y muestra los fallos también mediante alerta. `scripts/dev.ps1 check`: 44 pruebas, TypeScript y lint aprobados. No se ha confirmado que el fallo comunicado en iPhone corresponda a esta causa: pendiente de repetir el guardado en dispositivo.

Formulario simplificado (20/10/2026): `scripts/dev.ps1 check` aprobado con 43 pruebas, TypeScript y lint limpios. `scripts/dev.ps1 export` aprobado: Android 5,6 MB e iOS 5,3 MB. Nuevas pruebas: migración v1→v2 con observaciones y swells existentes, rollback ante fallo y claves foráneas restauradas; rangos/categorías al guardar y editar; conservación de metadatos antiguos; copias v2 e importación v1. Calidad usa colores semánticos con texto negro para contraste. Pendiente: revisión visual y gestos/teclado/VoiceOver del formulario en iPhone. Recargar por completo Expo Go para aplicar la migración; no desinstalar ni borrar datos.

Integración local (20/10/2026): incorporados mediante fast-forward los siete commits de David7ce hasta `53484a1`. Referencia de respaldo `codex/respaldo-antes-del-pull` en `2ef4c53`. `scripts/dev.ps1 install` aprobado; `scripts/dev.ps1 check` aprobado (38 pruebas, TypeScript y lint); `scripts/dev.ps1 export` aprobado para Android (5,6 MB) e iOS (5,3 MB). No se han probado la interfaz en dispositivo ni los instaladores de escritorio. npm informa 38 vulnerabilidades (20 moderadas, 18 altas); no se aplican correcciones forzadas. npm mantiene bloqueados los scripts de electron-winstaller, esbuild y unrs-resolver; las comprobaciones móviles anteriores pasan con esa configuración.

Escritorio e instaladores (16/10/2026): `npm run check` aprobado con 38 pruebas, TypeScript estricto y lint limpio, ya incluyendo los módulos `.web.*` nuevos (`OsmMap.web.tsx`, `PhotoImage.web.tsx`, `photos.web.ts`, `backupFiles.web.ts`, `webStorage.ts`, `desktopBridge.ts`). `npm run desktop:export` aprobado: `dist-web/` con `entry` de 3,8 MB, worker de SQLite de 133 KB y `wa-sqlite.wasm` de 621 KB. **Esto no valida el arranque de Electron, el mapa en pantalla, las fotos en IndexedDB, los diálogos de copia ni ningún instalador `.exe`/`.dmg`/`AppImage`: no se ha ejecutado `npm run desktop:build` en ningún sistema.** El alcance y la lista de comprobación pendientes están en [`DESKTOP.md`](DESKTOP.md).

Workflow de APK (16/10/2026): la ejecución 38825126482 falló en *Setup Android SDK* porque `android-actions/setup-android@v3` llamaba a `sdkmanager tools`, paquete que ya no existe en los cmdline-tools 16.0 (`Warning: Failed to find package 'tools'`, exit code 1). Se actualiza a `@v4`, que lo descarta explícitamente. También se suben las acciones a versiones sobre Node 24 y se fija `ubuntu-24.04`. **La corrección no se ha ejecutado todavía: la siguiente ejecución del workflow es la que debe confirmarla.**

Instalación multiplataforma, portada de olas, perfiles de rompiente y CI/CD (16/10/2026): `scripts/dev.ps1 check` y `./scripts/dev.sh check` aprobados con 38 pruebas, TypeScript estricto y lint limpio. Se añaden pruebas automatizadas para el resolutor de entorno (`tests/install.test.ts`), persistencia y borrado de fotos de portada de olas (`tests/spots.test.ts`), y validación/repositorio SQLite real de perfiles de rompiente `BreakProfile` (`tests/profiles.test.ts`). Exportación Hermes Android/iOS aprobada (5,6 MB / 5,3 MB). La interfaz de foto de portada de ola y la sección de perfiles de rompiente quedan pendientes de aceptación manual e inspección visual en dispositivo/emulador.

Fase 4: `scripts/dev.ps1 check` aprobado con 33 pruebas, TypeScript estricto y lint limpio. Se prueban restauración de todas las tablas tras reapertura, IDs/NULL/unidades, políticas de conflictos, ausencia de duplicados, fotos locales conservadas, rollback con fallo inducido, resumen obsoleto, identidades cruzadas, formatos corruptos/incompatibles, JSON sin fotos y GeoJSON [longitud, latitud]. Exportación Android/iOS aprobada (5,6 MB / 5,3 MB). No se han importado fixtures ni exportado coordenadas del usuario para estas pruebas. Selección/guardado de archivos y menú de compartir pendientes de prueba manual en Android/iOS; protocolo en `docs/BACKUPS.md`.

Metro reiniciado con caché limpia tras instalar DocumentPicker y Sharing; bundle de desarrollo Android servido correctamente (3557 módulos). Comprobación de versiones Expo en modo offline aprobada, con la limitación de ese modo. ADB aceptó la apertura de Ajustes y la consulta reciente de errores ReactNativeJS no devolvió entradas. Esto no verifica visualmente las nuevas pantallas.

Revisión de fase 2: 22 pruebas aprobadas, TypeScript estricto y lint limpios. Se ejecuta ahora el repositorio real de olas, además de las pruebas de esquema. Incluye 20 olas tras reapertura, actualización/favoritos, filtros, integridad, borrado en cascada, rollback y rechazo de ediciones obsoletas. Detalles, correcciones y límites en `docs/PHASE_2_CHECKS.md`. Los datos personales del emulador no se utilizan para estas pruebas.

Exportación posterior a las correcciones de fase 2: Android e iOS aprobados. Bundle de desarrollo Android servido correctamente; emulador conectado y Expo Go activo. No se encontraron entradas en la consulta reciente de errores ReactNativeJS. Las comprobaciones de gestos, teclado y permisos permanecen pendientes de interacción nativa.

Fase 3: `scripts/dev.ps1 check` aprobado con TypeScript estricto, lint sin avisos y 16 pruebas. Las nuevas pruebas ejecutan el repositorio de observaciones sobre SQLite real de Node: varias jornadas, swells, reapertura de archivo, edición/borrado independiente, rollback ante fallo, filtros parametrizados y paginación. Se verifican decimales con coma, NULL frente a cero, proveedor/datum, fechas imposibles y horas inexistentes/repetidas de Canarias. Esto no sustituye probar el formulario ni el selector de fotos en Android/iOS.

Exportación final de fase 3 Android/iOS aprobada (bundles Hermes de 5,5 MB y 5,2 MB). Comprobación offline de compatibilidad Expo aprobada con la limitación propia de ese modo. Metro reiniciado con caché limpia tras instalar las dependencias fotográficas; la solicitud de desarrollo Android terminó correctamente (3545 módulos). Expo Go reabierto mediante ADB en Mis olas, sin borrar datos. El arranque y la generación de bundles no validan visualmente las nuevas pantallas.

Aceptación comunicada por el usuario: guardado de olas y mapa comprobados y aprobados en el emulador. No se atribuye a esta aprobación la ejecución de los veinte casos o de pruebas no descritas por el usuario. El nuevo flujo de jornadas tiene su protocolo en `docs/OBSERVATIONS.md` y queda pendiente de aceptación manual.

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

La fase de observaciones ya dispone de formularios y pruebas de repositorio; su interfaz, fotos, permisos y persistencia en el dispositivo requieren el protocolo de `docs/OBSERVATIONS.md`. La fase de copias está implementada y sus operaciones SQLite probadas; quedan las pruebas nativas de `docs/BACKUPS.md`. Estado histórico: posteriormente el usuario aceptó la fase 5 el 20/10/2026 y autorizó empezar previsiones. No se da por ejecutado cada caso nativo de esta lista.

Exportación posterior a la corrección de guardado: Android e iOS aprobados (5,6 MB / 5,3 MB). La ejecución en el iPhone sigue pendiente de confirmación.

Exportación de inicio de fase 6: scripts/dev.ps1 export aprobado para Android (5,6 MB) e iOS (5,3 MB). Esto verifica la generación de bundles, no la ejecución del nuevo flujo en dispositivo.

Previsión desde la ola (20/10/2026): posición de la ola como entrada, selección marina del proveedor, distancia a la cuadrícula devuelta y rechazo de respuesta sin alturas. Check aprobado: 50 pruebas, TypeScript y lint. Exportación Android/iOS aprobada (5,6 MB / 5,3 MB). Tests con fixtures; consulta real y flujo de confirmación en iPhone pendientes. No se garantiza búsqueda exhaustiva del punto con datos más cercano: se delega la selección marina a Open-Meteo.

Distribución 0.2.0 (20/10/2026): eliminado texto bajo Comparar mis olas. Check local aprobado (62 pruebas, TypeScript, lint); exportación Android/iOS aprobada (5,7 MB / 5,3 MB). APK nativo pendiente del workflow remoto al registrar esta entrada. EAS configurado; no se ha compilado ni distribuido iOS. El usuario confirma no disponer de Apple Developer. No se han contratado servicios ni enviado datos del diario.

Publicación Android (21/10/2026): ejecución 39511767855 compiló correctamente el APK, pero actions/upload-artifact falló por cuota de almacenamiento y bloqueó el adjunto a Releases. Se elimina esa subida duplicada: el APK y su SHA256 se publican directamente en Releases. No se borran artefactos existentes ni se contrata almacenamiento. Pendiente de reejecución al registrar esta entrada.

Entrega Android 0.2.0 (21/10/2026): ejecución corregida 39514285868 con ambos jobs aprobados; APK publicado en Releases y descargado a dist/release-0.2.0/. Tamaño 47.543.369 bytes. SHA256 coincide con el publicado: 8887395839017aa3439e5208e94d07a307f02dd168401c6b3547b09020f43410. Comprobada inclusión de AndroidManifest.xml, classes.dex y assets/index.android.bundle. CI 39514285882 aprobado en Windows/Linux y exportación. Esto no prueba instalación/arranque del APK en un teléfono físico. iPhone pendiente de Apple Developer, sin IPA ni TestFlight.
