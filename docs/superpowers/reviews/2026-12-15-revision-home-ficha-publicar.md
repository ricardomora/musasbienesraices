# Revisión de vistas: home, ficha y publicar (paso 3)

*15-dic-2026. Revisado en www.musasbienesraices.com (home y la ficha de "Apt de lujo") y en local contra producción (/publicar, pasos 1 y 2 sin guardar; el paso 3 leído del código). Móvil a 375–390 px y escritorio a 1280 px. Referencia: propiedash.com (home y ficha; su flujo de publicar pide cuenta).*

Esto es solo la revisión. No se cambió código. Cada hallazgo dice qué se ve hoy, por qué importa y qué propongo. Ricardo aprueba qué se arregla y en qué orden.

## Resumen

Lo más importante, en una línea cada uno:

1. En la ficha en móvil, el nombre del agente se corta a "r…" y el @ a "@.": el contacto, que es el objetivo de la ficha, se ve roto.
2. En la ficha, el precio aparece debajo de la descripción, fuera de la primera pantalla, y dice "USD 80.000 USD".
3. La ficha no tiene un botón de contacto fijo en móvil. Propiedash sí: precio y "Enviar mensaje" siempre visibles abajo.
4. La misma idea tiene cuatro nombres: "Realtor Calificado", "Realtor verificado", "Agente verificado" y "Musas Revisado". Y "Musa ✦", la marca diferencial, todavía no aparece en ningún lado.
5. En el home, la primera pantalla del móvil es solo el título y el buscador: no se ve ni un inmueble.

## Home

### Alto

**H1. En móvil la primera pantalla no muestra ningún inmueble.**
- Hoy: el logo "Musas.", una etiqueta en mayúsculas, el título en dos líneas, el subtítulo, las pestañas y un buscador de 4 campos llenan los 812 px. Los inmuebles empiezan después de otros 9 chips de tipo.
- Por qué importa: con 6 inmuebles, la mejor prueba de que Musas es un portal sincero es ver fichas reales enseguida. Hoy el visitante tiene que hacer scroll para saber si hay algo.
- Propuesta: buscador compacto en una línea (zona o título + botón de filtros que abre el resto en una hoja), título de una línea, y la primera tarjeta asomando en la primera pantalla.

**H2. Los nombres de los niveles no coinciden entre vistas.**
- Hoy: la tarjeta dice "REALTOR CALIFICADO" sobre la foto y "Realtor Calificado · @usuario" abajo; la ficha dice "REALTOR VERIFICADO"; el perfil dice "Agente verificado". La revisión del inmueble se llama "Musas Revisado", que se confunde con el nivel "Musa".
- Por qué importa: la confianza es la propuesta de valor. Si el sello cambia de nombre en cada pantalla, nadie aprende qué significa.
- Propuesta: dos ejes con un nombre fijo cada uno, usados igual en tarjeta, ficha, perfil y admin:
  - Persona: "Agente verificado" y "Musa ✦".
  - Inmueble: "Revisado por Musas" (check verde) y "En revisión".

**H3. Demasiadas etiquetas sobre la foto de la tarjeta.**
- Hoy: hasta tres a la vez ("En verificación", "REALTOR CALIFICADO", "EN VENTA") más el corazón y las flechas.
- Por qué importa: tapan la foto, que es lo que más vende, y compiten entre sí.
- Propuesta: sobre la foto, solo el estado del inmueble (revisado o en revisión) y el corazón. La operación va junto al precio ("Venta · USD 80.000"); el nivel del agente, en su línea abajo.

### Medio

**H4. Formato del precio distinto en cada lugar.**
- Hoy: tarjeta "$80,000 USD" (coma y moneda dos veces); ficha "USD 80.000 USD"; filtro "Hasta USD 80.000".
- Propuesta: un solo formato venezolano en todo el sitio: "USD 80.000" (y "USD 1.100/mes" en alquiler).

**H5. Los tipos de inmueble aparecen dos veces.**
- Hoy: el desplegable "Tipo de inmueble" del buscador y, justo debajo, 9 chips con los mismos tipos.
- Propuesta: dejar los chips (un toque, más rápido en móvil) y quitar el desplegable; o al revés, pero no ambos.

**H6. Menú distinto en el home y en las demás páginas.**
- Hoy: en escritorio, el home muestra "Explorar · Publicar un inmueble · Iniciar sesión"; la ficha muestra "Explorar · Mapa · Preferencial · Realtors · Ayuda · Entrar".
- Propuesta: un solo menú en todo el sitio, con "Publicar" siempre visible.

### Bajo

- **H7.** "Porque elegir una Musa…" debe ser "Por qué elegir una Musa".
- **H8.** "1 baños", "1 hab." mezclan plural y abreviatura: "1 baño", "2 habitaciones" (o "2 hab." y "1 bañ." de forma pareja).
- **H9.** Etiquetas en mayúsculas espaciadas ("COMPRA, VENTA Y ALQUILERES", "BUSCAR POR ZONA O TÍTULO"): se leen peor y suman ruido. Pasarlas a texto normal.
- **H10.** Inmuebles de prueba visibles en producción ("[PRUEBA] Compresión de fotos", primero en la lista). Se resuelve con la limpieza pendiente.

## Ficha del inmueble

### Alto

**F1. El nombre del agente se corta en móvil.**
- Hoy: en la caja "Realtor verificado", los botones WhatsApp e Instagram ocupan el ancho y el nombre queda "r…" y el usuario "@.".
- Por qué importa: es la caja de contacto. Se ve rota justo donde la persona decide escribir.
- Propuesta: en móvil, nombre y @ en una fila completa y los botones debajo, a lo ancho. Foto del agente más grande y enlace "Ver perfil".

**F2. El precio está escondido y repetido.**
- Hoy: orden en móvil: foto, zona, título, "VENTA · USD", caja del agente, descripción y recién ahí "USD 80.000 USD". Queda fuera de la primera pantalla.
- Por qué importa: el precio es lo primero que busca cualquiera. En Musas además es parte de la promesa ("precio real").
- Propuesta: precio grande justo debajo del título, con operación y el historial de precio al lado ("Bajó de USD 95.000 a 89.000"). Agregar USD por m², como Propiedash.

**F3. No hay un botón de contacto siempre visible en móvil.**
- Hoy: ningún elemento fijo. Para contactar hay que volver a subir a la caja del agente.
- Propiedash: barra fija abajo con el precio y "Enviar mensaje".
- Propuesta: barra fija abajo con el precio y "Escribir por WhatsApp" (o "Preguntar" si el dueño no mostró su WhatsApp).

### Medio

**F4. En escritorio la ficha es una columna angosta.**
- Hoy: todo en una columna de ~900 px; a los lados, espacio vacío. El contacto queda abajo.
- Propuesta: dos columnas: galería y detalle a la izquierda; a la derecha, una tarjeta fija con precio, agente, nivel, WhatsApp y "Preguntar".

**F5. Faltan datos que generan confianza.**
- Hoy: no se ve cuándo se publicó, ni la ubicación en un mapa, ni un código corto del inmueble.
- Propiedash: "Publicado el 19-ago · hace 118 días", vistas, un código corto (dashcode) y "Ubicación y alrededores".
- Propuesta: "Publicado hace N días", mapa con la zona aproximada (el pin ya existe), y la URL corta para compartir.

**F6. No hay inmuebles parecidos al final.**
- Hoy: la ficha termina en las preguntas.
- Propuesta: "Otros en La Tahona" o "Del mismo agente", 3 tarjetas.

### Bajo

- **F7.** "VENTA · USD" debajo del título no aporta (la moneda siempre es USD). Unirlo al precio.
- **F8.** "Preguntas públicas en la ficha — queda el historial, sin chats sueltos." Explica el sistema en vez de invitar. Mejor: "Pregunta aquí y todos verán la respuesta."
- **F9.** La línea "Exclusiva · Representado por @usuario" solo aparece en inmuebles publicados después del paso 2. Pedirles a los agentes actuales que confirmen la exclusiva de sus inmuebles para que todos la muestren.

## Publicar

### Alto

**P1. El paso 2 es una sola página muy larga.**
- Hoy: sector, mapa con selector de capa, precio, condominio, habitaciones, baños, m², descripción, características, dos casillas de contacto con campos extra. Unos 12 campos seguidos, y el error aparece al final, en un aviso, cuando se pulsa "Guardar y seguir".
- Por qué importa: es donde más se abandona (ver F5 de BETA_SCRIPTS: "guardé y no publica").
- Propuesta: partirlo en dos pantallas cortas: "Dónde está" (sector y pin) y "Cómo es" (precio, medidas, descripción). Validar cada campo al salir de él, con el mensaje junto al campo.

**P2. El contacto se decide tarde y escondido.**
- Hoy: "Mostrar WhatsApp en la ficha (opt-in)" y "Mostrar Instagram (opt-in)" están al final del paso 2, apagados por defecto, y con la palabra "opt-in".
- Por qué importa: una ficha sin WhatsApp casi no recibe contactos.
- Propuesta: si la cuenta ya tiene WhatsApp, mostrarlo encendido con el número visible y un "No mostrar". Sin la palabra "opt-in".

### Medio

**P3. Textos internos en vez de instrucciones claras.**
- Hoy: "Completa la checklist — sin letra chica", "Básicos (venta/alquiler, título, ciudad) · en curso", "Fotos (mín. 1) y publicar".
- Propuesta: pasos con nombre corto ("Lo básico", "Dónde está", "Cómo es", "Fotos") y una línea de ayuda solo donde hace falta.

**P4. Selector "Mapa claro / Mapa oscuro" en el formulario.**
- No ayuda a publicar. Quitarlo (o que siga el tema del sitio).

**P5. Paso 3: la declaración de exclusiva queda debajo de las fotos y el botón "Publicar" aparece apagado sin decir por qué.**
- Propuesta: debajo del botón, la lista de lo que falta ("Falta: 1 foto · confirmar exclusiva"). Y mover la declaración arriba de las fotos, porque define cómo se verá la ficha.

### Bajo

- **P6.** Al publicar, el texto final menciona "En verificación" y "Musas Revisado". Unificarlo con los nombres de H2.
- **P7.** Recomendar "3 a 6 fotos" está bien; agregar ejemplos visuales pequeños (fachada, sala, cocina) en vez de una lista en texto.

## Ideas para que Musas se diferencie de Propiedash

Propiedash compite por volumen: 63.705 inmuebles, 2.186 agentes, directorio de abogados y fotógrafos, comparar lado a lado, precio en bolívares. Musas no le gana en cantidad. Le puede ganar en confianza y en trato.

1. **La ficha como certificado.** Un bloque arriba de la ficha que responda tres preguntas con datos de Musas: ¿es real el precio? (historial de precio), ¿quién lo representa? (exclusiva declarada, nivel del agente), ¿lo revisó alguien? (Revisado por Musas, con fecha). Propiedash muestra vistas y días; Musas muestra por qué creerle.

2. **Una Musa en cada ficha.** En lugar de solo "Contactar", ofrecer "Pedir que una Musa me acompañe" en inmuebles de dueños directos: conecta el portal con el servicio y con Preferencial.

3. **Un solo inmueble, un solo aviso.** Mostrar la regla en el home ("Cada inmueble aparece una sola vez, con su precio real") y contar en la ficha cuándo se bloqueó un duplicado. Es la diferencia más clara contra los portales donde el mismo apartamento sale cinco veces.

4. **Perfiles que venden al agente.** La página /usuario como tarjeta de presentación para Instagram: foto grande, Musa ✦, cursos, cifras de Musas y sus exclusivas. Pensada para pegar en la bio, no como un directorio más.

5. **Identidad visual propia.** Hoy el home usa foto de lujo con velo gris y titular en turquesa: se parece a cualquier portal. Propongo apoyarse en el nombre: tipografía editorial para los titulares, retratos reales de las Musas y un tono cálido y cercano. El acento neón actual se ve genérico; Propiedash ya se apropió del verde lima.
