# Sistema de diseño

Fuente principal: `docs/reference/Bajario_Manual_Tecnico.pdf`, v1.0, páginas 5–13 y 20. Identidad **Atlántico cartográfico**. El eslogan es «El diario de tus olas».

Tokens de marca: Atlántico #102E39, Marea #086F78, Espuma #D4EAE5, Arena #D5A05A, Niebla #F5F8F7, Tinta #0C1A22, secundario #52666F. El tema oscuro conserva exactamente los tokens semánticos del manual. Colores de calidad preparados en `src/design/tokens.ts`; nunca se deben utilizar sin etiqueta textual.

Sora 600/700 para títulos; Manrope 400/600 para interfaz. Archivos de fuente empaquetados mediante @expo-google-fonts, sin descarga remota al arrancar. El texto admite escalado del sistema.

Tarjetas de radio 16, botones 14, campos 12. Margen de pantalla 20, ritmo de 4 unidades, botones de al menos 48 y icono de ajustes de 48. Componentes: AppText, AppCard, AppButton, AppInput, EmptyState, ErrorState, LoadingState, SpotCard. El formulario usa teclado y desplazamiento adaptados a móvil.

La palabra «bajario ∿» es una marca tipográfica provisional; no sustituye el futuro isotipo vectorial B/ola. No se ha creado un icono de publicación definitivo.

Las composiciones siguen los wireframes: bienvenida, contadores, biblioteca, mapa útil y ficha con información estable. La fase 3 incorpora QualityBadge con etiqueta y color, Choice con estado accesible, ObservationCard, WaveFields y secciones desplegables para los campos opcionales. La ficha muestra historial y CTA Registrar condiciones; Hoy muestra las últimas jornadas. Los valores desconocidos se presentan como Sin dato. No hay botones que simulen funciones terminadas.

Pendiente de comprobación en teléfono: lectura exterior, TalkBack/VoiceOver, texto al 200 %, pantallas de 320–360 dp, orientación y teclado. No se presenta la inspección del PDF como una validación visual de la aplicación ejecutada.
