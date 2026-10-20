# Previsiones — inicio de fase 6

La fase 5 queda aceptada por el usuario el 20/10/2026. Esta aceptación no equivale a ejecutar cada caso del protocolo nativo.

## Implementado

En la ficha de cada ola: consulta manual de 48 horas de altura significativa, periodo medio y dirección de procedencia del oleaje combinado en mar abierto. Horas UTC convertidas a Atlantic/Canary. Datos ausentes aparecen como «sin datos». No se estima energía ni altura al romper.

Por petición expresa del usuario, la consulta parte ahora de la posición de la ola. Un segundo paso permite confirmar su envío a Open-Meteo. Se solicita cell_selection=sea para preferir una celda marina próxima. Se comprueba que haya alguna altura disponible (cero es válido); de lo contrario se muestra un error sin inventar datos. No se explora una malla de puntos alternativos: el proveedor no garantiza el punto globalmente más cercano con datos. La distancia mostrada se calcula respecto a las coordenadas de cuadrícula devueltas, sin modificar la ubicación de la ola ni su punto marino guardado. No se envían nombres, IDs, fotografías, observaciones ni perfiles. No hay consultas automáticas. Open-Meteo recibe el punto autorizado y la IP de conexión. La cuadrícula devuelta se conserva separada del punto solicitado en el resultado interno.

Los resultados viven solo en memoria de la ficha, con fecha de consulta visible; se eliminan al salir y no alteran SQLite ni las copias. No hay caché persistente ni funcionamiento offline de previsiones. Tiempo de espera: 15 segundos; cancelación al desmontar la ficha. La fecha de emisión del modelo es desconocida (NULL): no se sustituye por la hora de descarga ni por generationtime_ms. best_match es selección automática, no identificación de un modelo concreto.

## Fuentes revisadas el 20/10/2026

- https://open-meteo.com/en/docs/marine-weather-api — variables, unidades, fechas Unix, cuadrícula marina y resolución.
- https://open-meteo.com/en/terms — API gratuita solo para uso no comercial; licencia CC BY 4.0 y atribución. No se contrata ningún plan. Antes de comercializar se deben revisar las condiciones.

## Pendiente de fase 6

Viento, swell separado, caché persistente con caducidad, selector visual del punto marino y comparación explicable con historial y perfiles. Ningún índice de compatibilidad se presentará como probabilidad. La prueba real de red y la experiencia en iPhone siguen pendientes: los tests usan respuestas sintéticas aisladas y no consultan ubicaciones privadas.

## Comprobación en iPhone

1. Recargar Expo Go; abrir una ficha y preparar consulta. No debe enviarse nada al abrirla.
2. Pulsar Consultar previsión de esta ola y cancelar: no hay consulta.
3. Confirmar el uso de la ubicación de la ola; comprobar distancia al punto marino, horas, magnitudes y atribución.
4. Probar modo avión y reintento: aviso visible, nunca condiciones inventadas.
5. Volver al historial y comprobar que los registros no han cambiado.
