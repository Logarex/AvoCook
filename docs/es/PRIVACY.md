# Privacidad y datos

Actualizado: 6 de diciembre de 2026. AvoCook no incluye publicidad ni herramientas de análisis. Algunas funciones usan los servicios de red descritos a continuación.

## Mi cocina, voz y avisos locales

Planes, existencias, fechas, notas personales, etiquetas alimentarias, menús e historial se guardan localmente y separados por cuenta de recetas. Las notas privadas no se publican ni se incluyen en libros PDF. La copia completa de Mi cocina incluye estos datos y recetas; la copia habitual de recetas no incluye datos de Mi cocina.

Los comandos de cocina opcionales solicitan permisos de micrófono y reconocimiento de voz. Solo se usa un reconocedor local compatible, sin alternativa en red. AvoCook no guarda audio ni transcripciones. La escucha se detiene al salir del modo cocina o pasar a segundo plano.

Los avisos de existencias opcionales se programan en el dispositivo. Los nombres de productos pueden mostrarse en la pantalla bloqueada según los ajustes. Los ingredientes generados usan el modo de compra elegido, incluido el uso compartido o la sincronización con Recordatorios de Apple activados.

Las copias automáticas guardan hasta siete copias diarias de tus recetas y de Mi cocina en el almacenamiento propio de la app, en el dispositivo; no se suben a internet y siguen los ajustes de copia del dispositivo. Se incluyen las fotos guardadas solo en el dispositivo; las imágenes en línea quedan como enlaces. Puedes desactivarlas en Mi cocina > Copia.

Con una cuenta de Nextcloud, la sincronización opcional de Mi cocina guarda comidas, despensa, notas del diario, menús y preferencias alimentarias en `AvoCook/kitchen.json` de tus archivos de Nextcloud, intercambiado directamente con tu servidor como las recetas. Los temporizadores en curso, los ajustes de avisos y los identificadores de grupo de compras se quedan en cada dispositivo. Al desactivarla, el archivo sigue en el servidor hasta que lo elimines.

En iPhone, el widget Hoy lee un breve resumen (comidas del día, algunos productos por consumir y número de artículos pendientes) del almacenamiento compartido del App Group en el dispositivo. Los títulos, descripciones y palabras clave de las recetas guardadas se indexan localmente en Spotlight; el índice se borra al cerrar sesión. Los temporizadores pueden mostrarse como Actividades en vivo en la pantalla bloqueada y en la Dynamic Island; se inician localmente, sin servicio push.

## Recetas, Nextcloud y copias de seguridad

Las recetas y fotos locales se guardan en tu dispositivo. Se transmiten cuando eliges sincronizarlas, compartirlas, exportarlas o publicarlas. Nextcloud Cookbook y Pantry intercambian datos directamente con el servidor elegido. Las copias de Pantry y los traslados pendientes se guardan por separado para cada cuenta de Nextcloud. Cerrar sesión no copia automáticamente los productos de Pantry a la lista local. Con la sincronización del inventario de Pantry, tu inventario (nombres, cantidades, fechas, códigos de barras y lugares) se intercambia con los inventarios de Pantry elegidos y es visible para ese hogar; los datos nutricionales de Open Food Facts permanecen en el dispositivo.

Las credenciales de Nextcloud y las claves API de IA se guardan en el almacenamiento seguro del sistema mediante Expo SecureStore. Las recetas, fotos y preferencias normales usan SQLite, archivos o el almacenamiento de la app. El intervalo de actualización de recetas se guarda localmente con tus demás preferencias y no se transmite. iOS puede conservar datos seguros tras una reinstalación; las copias del dispositivo también pueden restaurar datos. Exporta tus recetas antes de desinstalar.

HTTPS es la opción predeterminada. Un servidor configurado expresamente con HTTP transmite credenciales, recetas e imágenes sin cifrado de transporte. La app muestra un aviso al conectar. Los archivos exportados pueden contener fotos y datos personales: elige dónde compartirlos.

## Firebase, comunidad y listas compartidas

AvoCook inicia una sesión anónima de Firebase al abrirse, también en modo local. Firebase recibe el identificador y la información de red necesaria para la conexión. No se pide correo ni contraseña para esta sesión.

Las recetas de la comunidad, nombres de autor, perfiles, valoraciones, avisos y listas compartidas usan Firebase. Las recetas publicadas son visibles para otros usuarios. Cualquier persona con el código de una lista puede unirse. Evita publicar información privada. Las reglas de acceso y conservación de Firebase se administran por separado de la app. Cerrar sesión o borrar datos locales no elimina el contenido remoto.

En Ajustes > Cuenta, «Eliminar mis datos de la comunidad» borra tus recetas publicadas, sus fotos subidas, tu seudónimo reservado y la propia cuenta anónima de Firebase. Tus valoraciones y avisos quedan como datos anónimos de valoración y moderación, sin vínculo con una identidad. Si vuelves a usar la comunidad se crea una identidad anónima nueva e independiente. Los autores que bloqueas se guardan solo en tu dispositivo y sus recetas se ocultan en tu vista de la comunidad.

## Importación, IA y traducción

El escaneo de una foto o un PDF de receta se hace en el dispositivo: el sistema lee el texto (Apple Vision en iOS, ML Kit en Android) y, si el dispositivo lo ofrece, su IA integrada lo organiza (Apple Intelligence o Gemini Nano). No se envía nada, no hace falta cuenta ni clave de API y las fotos no se guardan. El borrador solo se guarda si eliges Guardar.

La importación por URL descarga la página elegida directamente del sitio. Este recibe la información habitual de una solicitud de red.

La importación y generación con IA son opcionales y envían la foto seleccionada o el texto introducido al proveedor configurado en Ajustes, usando tu clave API. La cámara y la galería también permiten añadir imágenes locales. Las imágenes de recetas sincronizadas, compartidas o publicadas pueden salir del dispositivo.

La traducción automática de recetas de la comunidad envía su texto a Google Translate y, si falla, a MyMemory. No usa tu clave API de IA. Las recetas cargadas y las traducciones se guardan para leerlas sin conexión. Los proveedores procesan las solicitudes según sus propias condiciones y políticas de privacidad.

El asistente opcional del frigorífico envía una foto solo al elegir Analizar y los ingredientes confirmados y las preferencias visibles solo al elegir Generar. AvoCook no adjunta la foto a la receta ni la guarda en los datos de Mi cocina. Guardar el borrador editable es una acción separada que sigue los ajustes habituales de almacenamiento y sincronización. Tu proveedor puede cobrar estas solicitudes.

## Bodega y sumiller

Tus vinos, libro de bodega, catas, precios y ventanas de guarda se guardan en Mi cocina en el dispositivo, se incluyen en las copias de Mi cocina y en la sincronización opcional de Mi cocina con tu Nextcloud. Las fotos de etiquetas y facturas se leen en el dispositivo y no se conservan. La búsqueda por código de barras solo envía el código a Open Food Facts. Los recordatorios de la bodega son notificaciones locales.

El sumiller opcional envía un breve resumen de los vinos que siguen en tu bodega, el plato del que preguntas y tu pregunta al proveedor de IA configurado en Ajustes, con tu clave. Las comidas previstas, las notas y los precios solo se envían si lo permites, y puedes leer el texto exacto antes de enviarlo. En los planes gratuitos, los proveedores pueden usar las solicitudes para mejorar sus modelos.

## iCloud

Si activas la sincronización con iCloud en iOS, AvoCook guarda tus recetas personales y sus fotos, categorías y favoritos, planes de comidas, existencias, notas, bodega, lista de compra personal y preferencias de avisos en la base de datos privada de CloudKit de tu cuenta de Apple. Apple aloja estos datos. Los permisos, los tokens de notificaciones y los temporizadores en marcha se quedan en el dispositivo. Al desactivar la sincronización se interrumpe el intercambio desde ese dispositivo. La copia de iCloud sigue disponible en otros dispositivos con la misma cuenta.

## Recordatorios de Apple, actualizaciones y diagnóstico

Si la activas, la sincronización de compras lee y escribe en Recordatorios. Apple puede sincronizar los productos a través de tu cuenta, incluidas listas compartidas de iCloud, según tus ajustes.

Las instalaciones Android mediante APK consultan las versiones en GitHub. Las instalaciones de una tienda reciben sus actualizaciones por esa tienda. Abrir enlaces de recetas, ayuda o proveedores contacta con el destino elegido.

El diagnóstico guarda hasta 500 entradas en memoria durante la sesión actual. Los secretos conocidos se ocultan. La privacidad reforzada también oculta URL y direcciones, pero el texto libre puede contener datos personales. Revisa antes de compartir. No se envía nada automáticamente.

## Búsqueda por código de barras

La búsqueda por código de barras envía el código y el idioma a Open Food Facts. No envía imágenes de cámara, alimentos guardados ni fechas. Los nombres, cantidades, valores nutricionales y puntuaciones disponibles se guardan localmente con atribución bajo ODbL.

## Avisos de listas compartidas

Al activar avisos de una lista AvoCook, un relé Cloudflare Workers recibe el token push del dispositivo y comprueba la identidad Firebase y el acceso a la lista. Las listas permanecen en Firebase. Cloudflare D1 guarda identificadores técnicos de artículos, versiones, idioma, identificadores de instalación y tokens push, sin nombres de productos. Una tarea busca cambios pendientes con una cuenta de servicio Google de solo lectura. No se envían credenciales Nextcloud.

Los mensajes genéricos pasan por Expo Push y Apple o Google, incluso con la app cerrada, sin nombres de productos. Desactivar los avisos o salir de la lista elimina el registro en la siguiente conexión. Los registros caducan tras 90 días sin renovación y los envíos se borran tras dos días. Los temporizadores y avisos de caducidad se programan en el dispositivo.

## Contacto

Usa [el repositorio de GitHub](https://github.com/Logarex/AvoCook) o el botón de contacto de la app.

## Visitas del sitio y opiniones

El sitio utiliza GoatCounter en stats.nephoos.com para medir las visitas. Los datos recopilados se describen en su [política de privacidad](https://www.goatcounter.com/help/privacy). Este contador solo afecta al sitio; la app no incluye estadísticas de uso.

Dar mi opinión en Ajustes abre un correo o una incidencia de GitHub con tu mensaje y las versiones de la app y del sistema. Puedes revisarlo antes de enviarlo. Las incidencias de GitHub son públicas. Los diagnósticos no se adjuntan automáticamente.
