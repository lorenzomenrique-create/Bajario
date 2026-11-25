# Bajario — instrucciones permanentes

Las instrucciones explícitas del usuario prevalecen. La identidad **Atlántico cartográfico** y `docs/reference/Bajario_Manual_Tecnico.pdf` son las fuentes principales de diseño. El texto pegado original detalla el alcance; no confundir ejemplos con datos reales.

- React Native real, Expo y TypeScript estricto; no sustituir por una web que simule móvil.
- Una ola admite muchas observaciones. Spot, Observation, SwellComponent y BreakProfile son entidades separadas.
- No integrar previsiones hasta terminar y probar el MVP local. No inventar condiciones ni datos de ejemplo en producción.
- SQLite parametrizado, migraciones versionadas, claves foráneas activas, datos desconocidos NULL, fechas UTC y vista Atlantic/Canary.
- Las olas son privadas. No publicar, subir coordenadas, contratar servicios ni añadir analytics.
- Conservar confirmaciones de borrado y cambios sin guardar. Ubicación opcional y contextual.
- Usar tokens semánticos; Sora y Manrope; controles táctiles >=44; texto secundario claro #52666F.
- El trabajo abierto vive en el ROADMAP central de AgenticHub (`projects/working/ROADMAP.md`); este repo no tiene roadmap propio. Leer `docs/VERIFICATION.md` antes de continuar. No afirmar validación de dispositivo por compilar bundles.
- Ejecutar `scripts/dev.ps1 check` y exportación Android/iOS cuando cambie código móvil. En otro equipo con npm normal: `npm run check` y `npm run export`.
- Mantener README, CHANGELOG y pendientes honestos. No ejecutar `npm audit fix --force` para silenciar avisos cambiando Expo a una versión incompatible.
- Commits locales autorizados; publicación remota requiere autorización. No borrar archivos personales ni cambiar políticas de seguridad.
