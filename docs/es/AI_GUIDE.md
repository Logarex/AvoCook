# Añadir una IA gratuita a AvoCook

AvoCook funciona sin IA: recetas, bodega, maridajes, lectura de etiquetas y facturas se hacen en tu teléfono. Una clave de IA añade dos cosas: importar una receta desde la foto de un plato o un texto libre, y hacerle tus propias preguntas al sumiller.

AvoCook no tiene cuenta de IA propia: usas **tu** clave, del proveedor que elijas. Varios proveedores tienen un plan gratuito.

## Configurar una clave

1. Abre **Ajustes › Asistente de recetas** y despliega **Configurar el asistente**.
2. Elige un proveedor y toca **Crear una clave**. Inicia sesión en la web del proveedor.
3. Crea una clave de API y cópiala.
4. De vuelta en AvoCook, toca la tarjeta del proveedor (aparece una marca) y pega la clave en **Clave API**. Deja **Modelo** en Automático.
5. Pruébalo: abre **Reservas › Bodega › Sumiller** y pregunta «¿Qué botella abro esta noche?».

La clave se guarda en el almacenamiento seguro del teléfono (Llavero o Keystore). Nunca se sincroniza, se copia ni se envía a AvoCook.

## ¿Qué proveedor?

| Proveedor | Plan gratuito | Conviene saber |
| --- | --- | --- |
| [Google Gemini](https://aistudio.google.com/apikey) | Sí, en Google AI Studio | Crea una clave en Google AI Studio. Las cuotas dependen de tu cuenta. Lee fotos. |
| [Mistral](https://console.mistral.ai/api-keys) | Sí, plan «Experiment» | Proveedor francés, pensado para probar. Puede pedir verificación por teléfono. |
| [Groq](https://console.groq.com/keys) | Sí | Modelos abiertos muy rápidos. Algunos leen fotos. |

Los planes gratuitos cambian a menudo: la página del proveedor es la referencia para límites y condiciones. Si ves «cuota superada», espera un poco o prueba otro proveedor.

## Privacidad

- En los planes gratuitos, **los proveedores pueden usar tus solicitudes para mejorar sus modelos**. No envíes nada que quieras mantener privado.
- AvoCook solo envía lo que necesita la solicitud. Para el sumiller: los vinos que siguen en tu bodega (nombre, color, añada, cantidad, estado), el plato si lo hay, y tu pregunta. Las comidas previstas, las notas y los precios solo se envían si los activas en **Lo que el sumiller puede leer**.
- **Ver lo que se envía** muestra el texto exacto antes de preguntar.
- El sumiller solo puede recomendar botellas de tu bodega: cualquier otra botella que cite la IA se elimina antes de que veas la respuesta.

## Sin clave

Los maridajes bajo tus comidas previstas, la lista del sumiller, las ventanas de guarda y los recordatorios funcionan sin conexión, sin IA. El escaneo de una página de libro o de un PDF también se hace en el teléfono.

[Guía de cocina](GUIDE.md) · [Privacidad](PRIVACY.md) · [Datos de la bodega](../CELLAR.md)
