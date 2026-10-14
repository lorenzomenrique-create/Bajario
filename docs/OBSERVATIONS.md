# Registro de condiciones — fase 3

Fecha/hora de Canarias y calidad son obligatorias. Los datos numéricos vacíos se guardan como NULL; cero es un valor conocido. Se aceptan decimales con coma, 360° se normaliza a 0° y los periodos deben ser mayores que cero. No se asigna una calidad por defecto.

El formulario conserva separados el oleaje principal y hasta tres componentes adicionales. Los registros negativos tienen el mismo detalle y peso de conservación que los positivos. La energía exige indicar su proveedor y la altura de marea su datum; no se convierten ni se calculan valores desconocidos. El origen puede ser manual, instrumento o modelo anotado por el usuario; esto no activa ninguna descarga de previsiones.

El historial aplica filtros por calidad, intervalo de fechas de Canarias (ambos días incluidos), fase de marea, altura mínima y periodo mínimo del oleaje principal. Los filtros numéricos excluyen NULL. Se muestran 30 entradas inicialmente y se pueden cargar más; no hay límite total de jornadas por ola.

Las fotos se seleccionan mediante el selector del sistema y se copian al guardar. No se solicita cámara ni micrófono y no se suben imágenes. La selección o cancelación no bloquea guardar sin foto. Un cambio se mantiene en memoria hasta Guardar; abandonar la pantalla pide confirmación, pero matar el proceso puede perder el borrador. La recuperación de borradores tras cierre forzado no está implementada.

Validación manual de esta fase:

1. Crear dos jornadas para la misma ola, una Perfecta y otra No funciona. Guardar una solo con fecha/calidad y comprobar Sin dato, nunca ceros inventados.
2. En la otra introducir decimales con coma, dirección 360°, dos swells, viento, energía con proveedor y marea negativa con datum.
3. Adjuntar una foto, guardar, cerrar/reabrir y comprobar datos y foto. Cancelar el selector y probar acceso denegado donde el sistema lo solicite.
4. Editar una jornada y un swell. Confirmar que la otra jornada no cambia. Quitar un swell y foto con confirmación.
5. Filtrar historial por calidad, fechas y condiciones; limpiar filtros. Comprobar las tarjetas de Hoy.
6. Cancelar una edición con cambios y probar Seguir editando / Descartar, incluyendo Atrás del sistema.
7. Borrar una jornada con confirmación: la ola y la otra jornada deben conservarse. Verificar contador actualizado.
8. Probar modo avión después de cargar el proyecto en Expo Go, ambos temas, texto grande, teclado y controles en Android/iOS. Las teselas del mapa requieren conexión; los registros y fotos son locales.

Fuentes de las dependencias: https://docs.expo.dev/versions/latest/sdk/imagepicker/ y https://docs.expo.dev/versions/latest/sdk/filesystem/. Las versiones instaladas se toman del SDK 57 local, no del SDK que la documentación latest muestre en el futuro.
