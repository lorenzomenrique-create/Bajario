# Escritorio (Windows, macOS y Linux)

Bajario sigue siendo una aplicación React Native + Expo. La versión de escritorio **no es una web que sustituya al móvil**: reutiliza el mismo código fuente y las mismas migraciones SQLite, exportado con `expo export --platform web` y envuelto en un proceso de Electron que `electron-builder` convierte en instalador.

## Estado honesto

| Pieza | Estado |
| --- | --- |
| Exportación web (`npm run desktop:export`) | Comprobada: bundle de 3,8 MB, `dist-web/` con el WASM de SQLite (621 KB) y su worker (133 KB) |
| TypeScript, ESLint y 38 pruebas (`npm run check`) | Aprobadas incluyendo los módulos `.web.*` nuevos |
| Mapa OSM sin WebView | Implementado (`OsmMap.web.tsx`), **sin inspección visual todavía** |
| Fotos en IndexedDB y copias JSON por diálogo de escritorio | Implementados (`photos.web.ts`, `backupFiles.web.ts`), **sin prueba manual todavía** |
| Shell de Electron (`electron/main.cjs`, `preload.cjs`) | Escrito y sin probar en ejecución |
| Instaladores `.exe` / `.dmg` / `AppImage` | **No generados todavía.** Falta ejecutar `npm run desktop:build` en cada sistema y revisar el resultado |
| Compilación automática en GitHub Actions | **No añadida todavía** |

Nada de esto sustituye a la validación en Android/iOS descrita en [`VERIFICATION.md`](VERIFICATION.md).

## Comandos

```bash
npm ci                      # o ./scripts/dev.sh install
npm run desktop:dev         # compila dist-web y abre Electron en local
npm run desktop:export      # solo exporta dist-web
npm run desktop:build       # genera los instaladores en dist-desktop/
```

En Windows también puedes usar `.\scripts\dev.ps1 desktop` y `.\scripts\dev.ps1 desktop:build`.

## Formatos que produce `electron-builder`

Definidos en `electron-builder.yml`:

- **Windows:** `Bajario-Setup-0.1.0-x64.exe` (NSIS: asistente, elección de carpeta, accesos directos de escritorio y menú inicio).
- **macOS:** `Bajario-0.1.0-x64.dmg` / `Bajario-0.1.0-arm64.dmg` y `.zip`.
- **Linux:** `Bajario-0.1.0-x64.AppImage` y `.deb`.

El directorio de salida es `dist-desktop/` (ignorado por Git).

## Por qué el shell escucha en `127.0.0.1`

`expo-sqlite` en web persiste con OPFS dentro de un worker, y OPFS **solo funciona en un contexto seguro**. Un archivo abierto con `file://` no lo es, así que perderías el diario al cerrar. El proceso principal de Electron levanta un servidor HTTP atado exclusivamente a `127.0.0.1` (no se expone a la red local ni a internet) y carga la aplicación desde ahí.

## Diferencias respecto al móvil

| Función | Móvil | Escritorio |
| --- | --- | --- |
| Base de datos | `expo-sqlite` nativo | `expo-sqlite` WASM + worker + OPFS |
| Mapa | Leaflet dentro de `react-native-webview` | Leaflet inyectado en el DOM con el mismo bundle local |
| Fotos | Archivos en `Document directory/observation-photos` | Blobs en IndexedDB (siguen sin entrar en las copias JSON) |
| Guardar copia | Selector de carpeta nativo / compartir | Diálogo «Guardar como» nativo; sin diálogo, descarga del navegador |
| Seleccionar copia | `expo-document-picker` | Diálogo «Abrir» nativo; sin diálogo, `<input type=file>` |
| Ubicación | `expo-location` nativo | Geolocalización del navegador |

## Dependencias nuevas

`electron@44` y `electron-builder@26` se añaden como `devDependencies`. Consecuencias a tener en cuenta:

- `npm ci` instala unos 180 MB más y el binario de Chromium descarga ~110 MB.
- En CI ningún job ejecuta Electron, así que los workflows exportan `ELECTRON_SKIP_BINARY_DOWNLOAD=1` para evitar esa descarga.
- `npm audit` pasa de 30 a 38 avisos (20 moderados, 18 altos) por el árbol de `electron-builder`. No se ejecuta `npm audit fix --force`: rompería la compatibilidad con Expo.
- npm 11.19 controla los scripts de instalación con `allow-scripts`. Si `npm ci` omite el binario de Electron, apruébalo explícitamente con `npm install-scripts approve electron esbuild unrs-resolver electron-winstaller`. **No se ha modificado ninguna política de seguridad del proyecto para saltarte esa confirmación.**

## Pendiente antes de dar la instalación de escritorio por buena

1. Ejecutar `npm run desktop:build` en Windows, macOS y Linux y abrir los generados.
2. Comprobar en el paquete: alta/edición/borrado de olas y jornadas, reapertura con datos, mapa con teselas, fotos, copia JSON y GeoJSON, importación con resumen y tema claro/oscuro.
3. Confirmar que las copias no contienen fotografías ni rutas.
4. Añadir un job de GitHub Actions que genere los tres instaladores y los adjunte a la Release.
5. macOS sin cuenta de desarrollador Apple queda **sin firmar**: Gatekeeper pedirá clic derecho → Abrir.
