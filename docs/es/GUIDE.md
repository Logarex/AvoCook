# Guía de cocina

Las cuatro pestañas son Recetas, Comidas, Reservas y Compras. La Comunidad está arriba en Recetas y la bodega en Reservas; ambas pueden tener su propia pestaña en Ajustes › Apariencia, donde también eliges el color de la app. Las pantallas grandes pueden usar navegación lateral y vistas en columnas, teniendo en cuenta el tamaño del texto. Los iPhone compatibles usan controles Liquid Glass nativos.

## Organiza una receta

En el editor, indica la cantidad por separado, por ejemplo `250 g`. Usa el mismo nombre de grupo para los ingredientes que van juntos, como Masa o Salsa. Añade los utensilios y vincula los ingredientes y utensilios que necesitas en cada paso. Las etiquetas aparecen en la receta y en el modo cocina. También puedes añadir un ingrediente o utensilio desde el propio paso. **Añadir y vincular** lo guarda en la receta y lo asocia al paso actual.

Con Nextcloud Cookbook, las cantidades se sincronizan como parte del texto del ingrediente. Los campos separados, los grupos y los vínculos se guardan en el dispositivo y se incluyen en las exportaciones JSON y las copias de seguridad de AvoCook.

## Markdown

En los textos de las recetas puedes usar `**negrita**`, `*cursiva*` y enlaces como `[https://example.com](https://example.com)`. Markdown es opcional; también puedes escribir texto normal.

## Controla tus alimentos

Abre Reservas y añade alimentos a la nevera, despensa o congelador. Indica nombre, cantidad y fecha del envase. Un código de barras puede completar datos del producto. Activa los avisos de caducidad si quieres; puedes deshacer una marca de alimento consumido. Para compartir el inventario con tu hogar, abre las opciones en la parte superior de la lista y elige Nextcloud Pantry: cada lugar se asocia a un inventario de Pantry y los cambios van en ambos sentidos. Los productos utilizados quedan en Pantry a cero, en «Agotados en Pantry», para añadirlos a la lista de la compra.

## Planifica hoy y la semana

Abre Comidas para ver Hoy o elegir una semana. Añade una receta, comida sencilla, sobras o salida. Elige día, almuerzo o cena y raciones. Toca una comida para editarla o mantenla pulsada para arrastrarla a un día visible. Marca las comidas realizadas para guardarlas en el historial.

Desde el plan, revisa los ingredientes propuestos y elige cuáles comprar. Compara cantidades con tus alimentos reales. Sobras y salidas no añaden compras. En modo local, actualizar la semana conserva las entradas manuales y otras semanas.

## Cocina paso a paso

Abre una receta en modo cocina, sigue los pasos, consulta ingredientes y ajusta un temporizador. Los temporizadores continúan al salir de la pantalla. Los comandos de voz opcionales necesitan permisos y un motor local compatible.

## Ideas para cada día

Busca ideas con los ingredientes que tienes. Para productos de temporada, elige zona y mes y selecciona alimentos para buscar recetas o comprar. Las conversiones y sustituciones de repostería están en las herramientas.

## Asistente de nevera opcional

El asistente opcional usa tu proveedor y clave API. Escribe ingredientes o analiza una foto, corrige la lista y pide un borrador. Ábrelo en el editor para revisarlo y guardarlo. No se modifican automáticamente los alimentos ni la compra.

## Tu recetario ilustrado

Abre la herramienta de recetario, escribe un título y elige hasta 50 recetas. Confirma y exporta el PDF. Incluye fotos locales y de Nextcloud disponibles, sin notas privadas. Puedes compartir o imprimir el archivo.

## La compra, a solas o en compañía

En Compra, abre el selector de modo. Conserva una lista local, crea o únete a una lista AvoCook o elige una lista del hogar de Nextcloud Pantry. Los artículos se trasladan al cambiar. Activa avisos del grupo AvoCook para seguir los cambios de otros participantes. Recordatorios de Apple es opcional en iOS.

## Tu bodega

Abre Reservas y elige Bodega. Añade un vino escaneando su etiqueta, su código de barras o una pegatina QR de AvoCook, desde una factura en foto o PDF, desde una hoja de cálculo guardada en CSV, o a mano. Las etiquetas y facturas se leen en tu teléfono; revisa los campos marcados «revísalo» antes de guardar. AvoCook reconoce la denominación, completa la región, las uvas y la ventana de guarda con su catálogo integrado, y ordena tus botellas por estado: guardar, listo, en su mejor momento, beber pronto. Cada dato se puede corregir. Abre una botella, añade una nota de cata, imprime pegatinas QR o exporta la bodega como hoja de cálculo. Los recordatorios te dicen qué botellas beber este año y cuándo llegan los vinos a su mejor momento.

## Maridajes

Bajo cada comida prevista, AvoCook propone una botella de tu bodega con el motivo. Tócala para ver otras opciones. Estos maridajes se calculan en tu teléfono, sin IA. Con una clave de IA también puedes hacerle tus propias preguntas al sumiller; eliges lo que puede leer y ves el texto exacto antes de enviarlo. Para conseguir una clave gratuita, sigue [Añadir una IA gratuita](AI_GUIDE.md).

## Tus datos y conexiones

Las recetas funcionan localmente sin crear una cuenta. Conecta Nextcloud Cookbook para sincronizarlas con tu servidor. De forma predeterminada, la lista de recetas se actualiza desde Nextcloud cada minuto mientras la app está abierta; en Ajustes → Avanzado → Almacenamiento y mantenimiento puedes alargar ese intervalo o desactivar la actualización automática y usar el botón de actualizar o deslizar para actualizar. El menú, las existencias y las notas privadas se guardan por separado para cada cuenta. Se quedan en el dispositivo salvo que actives la sincronización de Mi cocina con tu servidor Nextcloud o la de inventarios con Pantry. Exporta solo las recetas o crea una copia completa con las fotos disponibles y los datos privados de tu cocina.

Desde la pantalla de copias de seguridad, exporta las recetas y Mi cocina. Guarda el archivo JSON en iCloud Drive o compártelo con Google Drive si está disponible. Cada exportación crea una copia que puedes restaurar más adelante, incluso con la sincronización de Nextcloud activada.

La comunidad y las listas compartidas usan Firebase, con una sesión anónima al iniciar. Los enlaces web, la búsqueda de productos y el asistente opcional usan sus respectivos servicios. La voz utiliza un motor local compatible, sin recurrir a la nube.

Copia las recetas y fotos de Nextcloud antes de pasar al modo local. En el iPhone y el iPad puedes sincronizar recetas, menús, tu lista de compra y Mi cocina con iCloud.

[README](README.md)
