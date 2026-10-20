# Previsión y afinidad — fase 6

El usuario confirma que ve la previsión real en su móvil. Esta entrega añade viento, periodos y afinidad; estos cambios nuevos todavía requieren comprobación en iPhone.

## Consulta

Un solo botón principal consulta Open-Meteo Marine y Weather usando la posición de la ola. El aviso breve informa del envío; el usuario ha solicitado eliminar la confirmación repetida. No hay consultas al abrir la ficha ni al cambiar el periodo. No se envían nombres, registros ni fotografías. El proveedor recibe coordenadas e IP. Las comparaciones con el diario se realizan localmente.

Marine usa cell_selection=sea; la cuadrícula próxima devuelta puede diferir de la posición de la ola. No garantiza la celda globalmente más cercana con datos. Se requiere alguna altura disponible; cero es válido. Se muestra distancia al punto marino. Weather aporta viento a 10 m en la posición de la ola; se empareja por instante UTC, nunca por índice. Si falla el viento, el oleaje permanece disponible con viento desconocido.

Se solicitan ocho días UTC para cubrir siete fechas de Canarias. Hoy y mañana usan fechas Atlantic/Canary; «Esta semana» significa los próximos siete días contando hoy. Solo se muestran horas desde la hora actual, incluyéndola. Los cambios de horario se resuelven por fecha local, sin suponer días de 24 horas. No se inventan horas ausentes.

## Baremo v2 (heurístico, no probabilidad)

La puntuación 0–100 mide afinidad, no frecuencia de éxito ni probabilidad calibrada. Se toman todas las observaciones y perfiles de esa ola, sin datos de otras olas. Cada referencia se compara como una combinación completa; no se mezcla la altura de una jornada con la dirección de otra.

Pesos: dirección del oleaje 40 %, altura 25 %, periodo 15 %, velocidad de viento 15 %, dirección de viento 5 %. Las variables desconocidas aportan cero cobertura, no coincidencia. Se exige referencia y previsión de altura y dirección de oleaje. Sin una referencia favorable suficiente no se calcula puntuación.

Dirección: diferencia angular mínima, respetando el cruce del norte y los intervalos de perfil; afinidad = max(0, cos(diferencia))². NE/NNE da aproximadamente 0,85; NE/NW y direcciones opuestas, cero. La suma ponderada se multiplica además por 0,15 + 0,85 × afinidad de dirección para que otras coincidencias no compensen un oleaje contrario.

Magnitudes: dentro del rango, afinidad 1. Fuera, decaimiento exp(-ln(2) × (distancia/escala)²). Escalas: altura max(0,5 m, mitad de la altura de referencia); periodo 2 s. El viento usa ahora una curva lineal por tramos sobre la distancia al rango de referencia: diferencia de 0–10 km/h = 100/100; 15 = 80; 20 = 55; 25 = 25; 35 = 5; 50 o más = 0. Por ejemplo, 14 km/h frente a calma da 84/100 en velocidad. Dentro del rango guardado siempre coincide; la tolerancia se mide respecto a sus límites, no es una clasificación absoluta del viento. Rangos abiertos de perfiles y categoría 50+ se respetan. Con viento inferior a 1 km/h no se compara su dirección.

Calidad de referencia: perfecta 1, buena 0,9, moderada 0,6, mala 0,25 y no funciona 0. Se selecciona el mayor encaje ponderado por calidad entre referencias favorables. La mayor semejanza con una referencia desfavorable lo reduce hasta un 70 %. Duplicar un registro no aumenta el resultado. Se muestra la referencia elegida, cobertura y desglose de cada factor. «Alta» >=75, «media» >=45 y «baja» <45 son etiquetas orientativas. Fondos semánticos pastel (con variantes oscuras): rojo 0–14, naranja 15–34, amarillo 35–59, verde claro 60–79 y verde 80–100. Sin puntuación usa fondo neutro y no equivale a cero.

Limitaciones: baremo inicial sin calibración; cantidad y diversidad del historial, marea, fondo, abrigo local y componentes de swell no modelados. Los registros no distinguen explícitamente altura al romper frente a mar abierto, lo que puede sesgar la comparación. Los perfiles no contienen periodo ni dirección de viento: esas variables no se evalúan con un perfil. No se presenta confianza estadística. La mejor hora es solo la de mayor puntuación entre las horas disponibles del periodo.

## Almacenamiento y fuentes

Resultados solo en memoria, sin actualización automática ni caché persistente; no modifican SQLite ni copias. Fecha de consulta visible; emisión del modelo desconocida (NULL). best_match indica selección automática de modelos. Tiempo máximo de consulta: 20 s; cancelación al desmontar.

Fuentes oficiales revisadas el 20/10/2026:
- https://open-meteo.com/en/docs/marine-weather-api
- https://open-meteo.com/en/docs — viento horario, unidades km/h y grados.
- https://open-meteo.com/en/terms — API gratuita solo para uso no comercial, atribución CC BY 4.0. La atribución queda como texto discreto, sin botón.

Pendiente de fase 6: pruebas nativas nuevas, calibración con más jornadas, swell separado, marea comparable y caché persistente con caducidad.

## Protocolo móvil

1. Recargar Expo Go y abrir una ola: no hay consulta automática. Pulsar Consultar: una sola acción, sin confirmación repetida.
2. Probar Hoy/Mañana/Esta semana; cambiar periodo no genera peticiones nuevas. Verificar fechas de Canarias y mejor hora.
3. Con registro favorable de altura/dirección, abrir motivos; contrastar NE con NNE y NW. Sin referencias suficientes, mostrar aviso sin puntuación.
4. Revisar viento ausente, modo avión, reintento, texto ampliado y paleta clara/oscura.
5. Confirmar que las jornadas y perfiles no han cambiado.

## Comparar todas las olas desde Hoy

Botón «Comparar mis olas» visible al entrar con olas guardadas, sin consultas automáticas. Permite Hoy/Mañana/próximos siete días. Cada ola se compara únicamente con sus registros y perfiles; se ordena de mayor a menor mejor puntuación horaria disponible del periodo. Los empates se resuelven por nombre e ID; los resultados sin puntuación quedan al final con el motivo. No se consultan olas que carezcan de referencias favorables con altura y dirección.

Máximo dos olas en curso (cada una solicita oleaje y viento), tiempo máximo 20 s por ola. Progreso, detención y errores independientes: un fallo no elimina otras respuestas. Al cambiar de periodo se reordenan las respuestas recibidas sin nuevas peticiones. No se guarda ranking persistente. Cambiar de ficha permite consultar su detalle de nuevo; no se garantiza idéntica puntuación si el proveedor actualiza entre consultas. Ningún dato del diario se modifica.

Pruebas manuales nuevas: ranking con varias olas, ola sin registros, error de una consulta, detener, cambio de fecha, paleta clara/oscura y flecha atrás sin texto «Tabs». Este ranking es afinidad heurística, no probabilidad estadística.