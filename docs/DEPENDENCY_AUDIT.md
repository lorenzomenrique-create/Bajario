# Auditoría de dependencias

`npm ls --depth=0` termina sin conflictos. Expo Doctor pasa 21/21 controles. Esto no equivale a una auditoría de seguridad limpia.

La auditoría npm del 14/10/2026 informó inicialmente 29 entradas afectadas (10 moderadas y 19 altas). Tras sustituir react-native-maps por Leaflet/WebView quedan 28 (10 moderadas y 18 altas), incluidas cadenas de dependencias. Causas identificadas inicialmente: braces <=3.0.3, node-forge <=1.4.0, decode-uri-component <=0.4.2 y uuid <11.1.1. Son dependencias indirectas de herramientas/paquetes Expo y navegación, no defectos independientes del código Bajario.

Las últimas versiones consultadas de braces y node-forge seguían incluidas en los rangos afectados. La remediación automática proponía cambios incompatibles, incluida una bajada a Expo 44 y un salto de Router a 58. No se aplicó `--force`. decode-uri-component tiene 0.5.0, pero cambiar un contrato indirecto mayor mediante override sin validación no se considera una corrección demostrada.

Antes de distribuir, reevaluar con `npm audit`, actualizar dentro del SDK compatible cuando existan correcciones y repetir pruebas nativas. Mantener Metro solo en una red de confianza. Esta entrega es una base de desarrollo y no está aprobada para publicación.

Fase 4, 14/10/2026: tras añadir DocumentPicker/Sharing, `npm audit` informa 29 entradas (11 moderadas, 18 altas, 0 críticas). La entrada moderada adicional corresponde a expo-sharing a través de @expo/config-plugins → xcode. Se documenta y se mantiene el SDK compatible; no se aplica `audit fix --force`.
