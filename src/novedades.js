// ─────────────────────────────────────────────────────────────────────────────
//  NOVEDADES — lo que ha cambiado en cada actualización de la app
// ─────────────────────────────────────────────────────────────────────────────
// Cada vez que se cambie algo en la app, AÑADE UNA ENTRADA NUEVA ARRIBA DEL TODO
// (con un id nuevo). Al abrir la app con la versión nueva, a cada persona le sale
// un aviso dentro de la app con estos cambios durante 15 segundos (solo una vez).
//
//   id:      algo único, p. ej. la fecha + un número ("2026-11-16-1")
//   fecha:   "DD/MM/AAAA"
//   titulo:  frase corta (opcional)
//   cambios: lista de cambios, en lenguaje normal (lo lee todo el equipo)

export const NOVEDADES = [
  {
    id: "2026-12-22-1",
    fecha: "22/12/2026",
    titulo: "🧾 Excel de facturas: fechas corregidas",
    cambios: [
      "Las facturas que se pasan al Excel del Drive salían con un día menos (10/11 aparecía como 09/11). Ya salen con su fecha correcta.",
    ],
  },
  {
    id: "2026-12-21-5",
    fecha: "21/12/2026",
    titulo: "🧾 Tabla de facturas igual que el Excel del Drive",
    cambios: [
      "La tabla y el formulario de facturas recibidas y emitidas tienen ahora solo los campos del «Registro de facturas» del Drive, en el mismo orden: Nº factura, Fecha, Proveedor/Cliente, Categoría (recibidas), Tipo de operación, Base, % IVA, Cuota IVA, Total, Estado y Fecha de pago/cobro.",
      "Además solo queda un campo para subir la foto o el PDF de la factura. Se copia en la carpeta de facturas del Drive con el mismo nombre que su fila del Excel (por ejemplo FACR_001.jpg o FACE_001.pdf).",
      "«+ Nueva factura» abre un formulario con todos esos campos en vez de una fila vacía.",
    ],
  },
  {
    id: "2026-12-21-4",
    fecha: "21/12/2026",
    titulo: "🧾 Facturas: todos los campos del Excel del Drive",
    cambios: [
      "Las facturas recibidas llevan su nº de registro correlativo (FACR_001, FACR_002…), que se rellena solo y es el «Nº factura» del Excel. El nº que pone el proveedor se sigue guardando aparte.",
      "Las facturas emitidas completas se numeran FACE_001, FACE_002… (antes FC2026/1). Simplificadas, rectificativas y recapitulativas siguen con su prefijo (FS, FRC, FRP).",
      "Al meter una factura ahora se piden todos los datos de la plantilla del Drive: tipo de operación, categoría (recibidas), estado y fecha de pago o de cobro. También hay IVA del 5,2 %.",
      "Las facturas recibidas se apuntan solas en «Registro de Facturas Recibidas 2026» y las emitidas en el Excel de la carpeta «libro», cada una en la hoja de su mes.",
      "En la lista de facturas, el botón ⚠️ Completar marca las que tienen datos sin rellenar; con ✏️ puedes editar cualquier factura.",
    ],
  },
  {
    id: "2026-12-21-3",
    fecha: "21/12/2026",
    titulo: "🎯 Los objetivos de lectura no suman puntos",
    cambios: [
      "En «Objetivos de lectura» ya no hay puntos ni botón para pasar a Bookpoints: es solo tu lista de libros por leer.",
      "Solo cuentan los libros que apuntes en 📚 Bookpoints (los que ya has leído). Si apuntaste ahí un libro que aún no has leído, bórralo de Bookpoints.",
    ],
  },
  {
    id: "2026-12-21-2",
    fecha: "21/12/2026",
    titulo: "🎯 Objetivos de lectura, más a mano",
    cambios: [
      "Los objetivos de lectura tienen su propia pestaña en Checkpoints: «🎯 Objetivos de lectura».",
      "Arriba de Bookpoints sale una tarjeta con tus objetivos (por leer, leyendo, leídos). Tócala para ir directo a ellos.",
    ],
  },
  {
    id: "2026-12-21-1",
    fecha: "21/12/2026",
    titulo: "🎯 Objetivos de lectura en Bookpoints",
    cambios: [
      "En Checkpoints › Bookpoints hay dos pestañas: «📖 Lecturas» (lo de siempre) y «🎯 Objetivos».",
      "En Objetivos cada uno tiene su apartado para apuntar los libros que quiere leer: título, autor, topic, puntos previstos, fecha para leerlo y notas.",
      "Tu apartado sale el primero y abierto. Puedes ver los objetivos de los demás, pero solo editas los tuyos.",
      "Toca el estado para pasar de «Por leer» a «Leyendo» y «Leído». Con «✓ Leído → Bookpoints» el libro se apunta solo en tus lecturas con la fecha de hoy.",
    ],
  },
  {
    id: "2026-12-18-2",
    fecha: "18/12/2026",
    titulo: "👥 Vuelve «Equipo»",
    cambios: [
      "El apartado de la barra de arriba vuelve a llamarse «Equipo». Dentro todo sigue igual.",
    ],
  },
  {
    id: "2026-12-18-1",
    fecha: "18/12/2026",
    titulo: "👥 Equipo ahora se llama Iquipo",
    cambios: [
      "El apartado «Equipo» de la barra de arriba pasa a llamarse «Iquipo». Dentro todo sigue igual.",
    ],
  },
  {
    id: "2026-12-16-1",
    fecha: "16/12/2026",
    titulo: "🧾 Facturas completas y al Excel del Drive",
    cambios: [
      "Al escanear una factura, Claude lee más datos: nº de factura, fecha, cliente o proveedor, concepto, base, IVA y total (y calcula lo que falte).",
      "«Aprobar» ahora es «Revisar y aprobar»: sale un formulario con todos los campos ya rellenados (también proyecto) para revisarlos antes de añadirla.",
      "En las emitidas se respeta el nº de factura que trae el PDF; el correlativo FC… sigue a un clic.",
      "Cada factura emitida o recibida que se aprueba, se cambia o se borra se apunta sola en el Excel de facturas del Drive, en su fila y sin duplicar.",
      "Botón «📊 Pasar todas al Excel» para meter de golpe las facturas que ya había.",
    ],
  },
  {
    id: "2026-12-10-9",
    fecha: "10/12/2026",
    titulo: "⏱ Tareas con su propio contador",
    cambios: [
      "Cada tarea tiene ahora su propio contador (botón ▶ de la tarjeta) y muestra horas, minutos y segundos: por ejemplo 1h 23m 45s.",
      "Ese contador va aparte del registro de ⏱ Horas: no suma ni resta en vuestras horas de la semana ni en el objetivo de 40 h, aunque la tarea se llame igual que un proyecto.",
      "En ⏱ Horas ya no aparece el desplegable de tareas.",
      "Al abrir una tarea ves cuánto tiempo le ha dedicado cada persona.",
    ],
  },
  {
    id: "2026-12-10-8",
    fecha: "10/12/2026",
    titulo: "✅ Tareas: sin revisión",
    cambios: [
      "Quitada la columna «Revisión» del tablero de tareas: ahora es Por hacer → Esta semana → En curso → Hecho.",
      "Ya no hace falta que otra persona revise una tarea para pasarla a Hecho.",
    ],
  },
  {
    id: "2026-12-10-7",
    fecha: "10/12/2026",
    titulo: "✅ Nueva pestaña: Tareas",
    cambios: [
      "Nuevo tablero de tareas del equipo: Por hacer → Esta semana → En curso → Revisión → Hecho. Arrastra las tarjetas (o usa las flechas ← → en el móvil).",
      "La semana va de viernes a viernes, como las horas: el viernes, en la Training Session, cada uno pasa a «Esta semana» lo que se compromete a sacar.",
      "Máximo 2 tareas en curso por persona, y antes de «Hecho» otra persona la revisa.",
      "Con el botón ▶ de una tarjeta empiezas a contar horas en esa tarea. En ⏱ Horas también puedes elegir la tarea a la que van tus horas.",
      "Vistas: Tablero, Mis tareas, Por proyecto y Cómo funciona.",
    ],
  },
  {
    id: "2026-12-10-6",
    fecha: "10/12/2026",
    titulo: "📁 Carpetas de hojas de gasto: Persona_Mes",
    cambios: [
      "En el Drive, la carpeta de cada persona dentro del mes se llama ahora Persona_Mes (p. ej. Asier Garcia_Noviembre).",
    ],
  },
  {
    id: "2026-12-10-5",
    fecha: "10/12/2026",
    titulo: "📁 Hojas de gasto en su carpeta del Drive",
    cambios: [
      "Las hojas de gasto aprobadas se guardan ahora en el Drive del equipo en 02Finanzas › 03hoja de gastos › año › mes › la carpeta de la persona que creó la hoja desde su cuenta.",
      "Todas las hojas ya aprobadas se han vuelto a guardar en ese sitio.",
      "Las facturas que se suben a la app van ahora a 02_FINANZAS › 02_FACTURAS › Facturas Emitidas / facturas recibidas.",
    ],
  },
  {
    id: "2026-12-10-4",
    fecha: "10/12/2026",
    titulo: "🛠️ Arreglado: descargar en PDF",
    cambios: [
      "Arreglado el error «Invalid margin array» al darle a ⬇ Descargar PDF en las hojas de gasto y en los libros de facturas.",
    ],
  },
  {
    id: "2026-12-10-3",
    fecha: "10/12/2026",
    titulo: "📁 Hojas de gasto a Drive, solas",
    cambios: [
      "Las hojas de gasto aprobadas se guardan solas en el Drive del equipo (en PDF), sin tocar ningún botón.",
      "Si alguna no llegó a subirse (o falló), la app la sube sola la próxima vez que la líder financiera o un admin abra la app, y lo vuelve a revisar cada 10 minutos.",
    ],
  },
  {
    id: "2026-12-10-2",
    fecha: "10/12/2026",
    titulo: "📄 Todo en PDF",
    cambios: [
      "Al aprobar una hoja de gastos, en el Drive del equipo se guarda todo en PDF y cada cosa por separado: la hoja en un PDF y cada ticket en su propio PDF (Ticket 1, Ticket 2…).",
      "Las fotos de los tickets se aligeran antes de subirlas: así ya no falla con las hojas que tienen muchas fotos (por eso faltaban algunas en Drive).",
      "El botón ⬇ Descargar de las hojas de gasto y los libros de facturas y de hojas de gasto ahora descargan un PDF (antes era un archivo HTML).",
      "Si algo falla al guardar en Drive, sale un aviso y se puede reintentar con 📁 Guardar en Drive.",
    ],
  },
  {
    id: "2026-12-10-1",
    fecha: "10/12/2026",
    titulo: "📋 Fechas más visibles en las hojas de gasto",
    cambios: [
      "En Hojas Gasto, la fecha de cada día de la tabla ahora sale en negro sobre fondo blanco, para que se lea bien.",
    ],
  },
  {
    id: "2026-12-09-5",
    fecha: "09/12/2026",
    titulo: "🗓️ Cada uno con su Google Calendar",
    cambios: [
      "En Calendario, cada persona ve ahora SU propio Google Calendar (el del correo con el que entra), y solo lo ve ella.",
      "La primera vez, comparte tu Google Calendar con lier.sanchez@alumni.mondragon.edu siguiendo los pasos que salen en el recuadro de Google Calendar.",
      "El botón «Añadir a Google Calendar» de las tareas las pasa a tu calendario.",
    ],
  },
  {
    id: "2026-12-09-4",
    fecha: "09/12/2026",
    titulo: "🔧 Calendario arreglado",
    cambios: [
      "Se arregla el fallo que no dejaba abrir la pestaña Calendario. Ya se ven las tareas y los eventos de Google Calendar.",
    ],
  },
  {
    id: "2026-12-09-3",
    fecha: "09/12/2026",
    titulo: "🗓️ Google Calendar en la app",
    cambios: [
      "La pestaña Calendario ya está conectada al Google Calendar de Lier (cuenta de alumni): abajo salen los próximos eventos y en la vista Mes aparecen junto a las tareas.",
      "Al abrir una tarea hay un botón «🗓️ Añadir a Google Calendar» para pasarla a ese calendario como evento de día completo.",
    ],
  },
  {
    id: "2026-12-09-2",
    fecha: "09/12/2026",
    titulo: "🎨 Vuelven los colores de siempre",
    cambios: [
      "Se quita el modo rosa: la app vuelve a su color normal.",
    ],
  },
  {
    id: "2026-12-09-1",
    fecha: "09/12/2026",
    titulo: "🌸 Finanzas: Otros ingresos + app en rosa",
    cambios: [
      "En Finanzas hay un apartado nuevo, «💰 Otros ingresos», para apuntar el dinero que entra sin factura (premios, retos, subvenciones, aportaciones…) y repartirlo entre personas. Suma en el resumen y en la cuenta de resultados.",
      "La app se pone rosa durante 24 horas 🌸 y luego vuelve sola a su color normal.",
      "Ya no sale la intro al abrir la app: entra directamente.",
    ],
  },
  {
    id: "2026-12-03-1",
    fecha: "03/12/2026",
    titulo: "📚 Nuevas actividades en Horas",
    cambios: [
      "En el registro de horas ya puedes elegir \"Lectura\" y \"Project Coaching\" dentro de Otras actividades.",
    ],
  },
  {
    id: "2026-12-01-10",
    fecha: "01/12/2026",
    titulo: "🎬 Intro con más calidad",
    cambios: [
      "La intro de la app se ve más nítida: bordes más limpios, sin cuadraditos y en alta resolución.",
    ],
  },
  {
    id: "2026-12-01-9",
    fecha: "01/12/2026",
    titulo: "🎬 Nueva intro al abrir la app",
    cambios: [
      "Al abrir la app sale una intro con sonido y al final el logo de KEIA. Sale una vez cada vez que abres la app y te la puedes saltar tocando la pantalla.",
      "Si el móvil no deja que suene sola, sale «▶ Toca para empezar».",
    ],
  },
  {
    id: "2026-12-01-8",
    fecha: "01/12/2026",
    titulo: "Intro al abrir la app",
    cambios: [
      "La intro que salía al abrir la app ya no sale (era una prueba). La app se abre directamente como antes.",
    ],
  },
  {
    id: "2026-12-01-7",
    fecha: "01/12/2026",
    titulo: "🔥 Nueva intro al abrir la app",
    cambios: [
      "Al abrir la app sale una intro corta de KEIA (chispa → llama → K) que termina con el logo. Sale una vez cada vez que abres la app y se salta tocando la pantalla.",
    ],
  },
  {
    id: "2026-12-01-6",
    fecha: "01/12/2026",
    titulo: "🔧 Arreglado: la app se caía",
    cambios: [
      "Arreglado un fallo por el que la app se quedaba en blanco a los demás cuando alguien añadía o aprobaba una factura.",
      "Arreglado también que las customer visits nuevas de los compañeros no aparecían hasta recargar.",
      "Si algo vuelve a fallar, en vez de quedarse en blanco sale un aviso con un botón para recargar.",
    ],
  },
  {
    id: "2026-12-01-5",
    fecha: "01/12/2026",
    titulo: "📁 Hojas de gastos en Drive, por mes",
    cambios: [
      "Las hojas de gastos aprobadas se guardan en Drive dentro de su año y su mes: FINANZAS › Hoja de Gastos › 2026 › Noviembre. El mes es el de los gastos (no el día en que se aprueba).",
      "Los nombres llevan el mes en vez de la fecha: «Leire - Noviembre - 64,51 €».",
      "Las hojas aprobadas tienen el botón «📁 Guardar en Drive» (líder financiera y admin) para guardar las que se aprobaron antes de que existiera esto. Si ya está en Drive, no la repite.",
    ],
  },
  {
    id: "2026-12-01-4",
    fecha: "01/12/2026",
    titulo: "❌ Hojas de gastos rechazadas: motivo y corrección",
    cambios: [
      "Cuando la líder financiera rechaza una hoja de gastos, tiene que escribir el motivo. Ese motivo sale en la hoja rechazada y a quien la envió le llega un aviso.",
      "Las hojas rechazadas tienen el botón «✏️ Corregir y volver a enviar»: se abre la hoja con todo lo que tenía (días, gastos, tickets…), corriges lo que haga falta y pulsas «🔁 Volver a enviar». No hay que empezar de cero.",
      "Al reenviarla vuelve a Pendientes marcada como «🔁 Corregida y reenviada», con el motivo del rechazo anterior a la vista.",
    ],
  },
  {
    id: "2026-12-01-3",
    fecha: "01/12/2026",
    titulo: "🧾 Facturas por trimestres y libros",
    cambios: [
      "Facturas recibidas (gastos): nueva columna «Nº Factura» para apuntar el número que pone el proveedor (también al aprobar una escaneada).",
      "Emitidas y recibidas ahora van por año → trimestre (1º, 2º, 3º y 4º) → mes (enero, febrero…), con el recuento de cada mes, de cada trimestre y el total del año.",
      "Cada trimestre tiene su botón «⬇ Libro» para descargar el libro de facturas de esos tres meses, y al final del año el «⬇ Libro anual» con todo el año y el recuento por trimestres.",
    ],
  },
  {
    id: "2026-12-01-2",
    fecha: "01/12/2026",
    titulo: "📁 Hojas de gastos también en Drive",
    cambios: [
      "Cuando la líder financiera aprueba una hoja de gastos, se guarda sola en el Drive del equipo: FINANZAS › Hoja de Gastos › año, en una carpeta con el nombre de la persona, la fecha y el total. Dentro va la hoja en PDF y todos los tickets.",
    ],
  },
  {
    id: "2026-12-01-1",
    fecha: "01/12/2026",
    titulo: "📁 Facturas también en Drive",
    cambios: [
      "Cada factura (PDF) que subáis en Finanzas se guarda también automáticamente en el Drive del equipo: Finanzas › Facturas › Facturas emitidas (ingresos) o Facturas recibidas (gastos), con el nombre de quien la ha subido.",
    ],
  },
  {
    id: "2026-11-30-4",
    fecha: "30/11/2026",
    titulo: "👥 Cambio en el equipo",
    cambios: [
      "Sara ya no forma parte de KEIA: deja de salir en las listas, rankings y selectores de la app y ya no puede entrar. Sus datos antiguos siguen contando en los totales.",
    ],
  },
  {
    id: "2026-11-30-3",
    fecha: "30/11/2026",
    titulo: "🧾 Hojas de gasto: cómo enviarlas",
    cambios: [
      "Junto a los botones de la hoja de gastos se explica cómo funciona: 💾 Guardar durante el mes para ir añadiendo gastos y ✅ Generar y enviar a final de mes para que la líder financiera, Naroa, la apruebe.",
    ],
  },
  {
    id: "2026-11-30-1",
    fecha: "30/11/2026",
    titulo: "💰 Cambios en Finanzas",
    cambios: [
      "💰 Ingresos y gastos ahora es solo un resumen de todo lo que entra y sale (facturas, hojas de gasto y banco). Ahí ya no se añade nada.",
      "📄 Las facturas ya cuentan en el total: las de ingreso suman y las de gasto restan. Se sube el PDF de cada una igual que antes.",
      "🧾 Hojas de gasto: nuevo botón 💾 Guardar para ir metiendo los gastos durante el mes sin enviarla. Al final del mes pulsa ✅ Generar y enviar y la líder financiera la aprueba.",
    ],
  },
  {
    id: "2026-11-27-1",
    fecha: "27/11/2026",
    titulo: "📣 Aviso de hojas de gastos aprobadas",
    cambios: [
      "Cuando la líder financiera aprueba una hoja de gastos, a todo el equipo le llega una notificación con quién la envió, el importe y el proyecto.",
      "Llega a quien tenga activadas las notificaciones de la app (las mismas de los recordatorios de horas).",
    ],
  },
  {
    id: "2026-11-26-15",
    fecha: "26/11/2026",
    titulo: "🧩 Formación ahora es Tech Skills",
    cambios: [
      "En el registro de horas, la actividad \"Formación\" pasa a llamarse \"Tech Skills\".",
    ],
  },
  {
    id: "2026-11-26-14",
    fecha: "26/11/2026",
    titulo: "📱 Barra de apartados en el móvil",
    cambios: [
      "En el móvil, la barra de arriba (Inicio, Equipo, Horas, Checkpoints…) ya solo se mueve de izquierda a derecha: no sube ni baja.",
    ],
  },
  {
    id: "2026-11-26-13",
    fecha: "26/11/2026",
    titulo: "🤍 Menos colores, todo en cristal",
    cambios: [
      "Se acabaron los colores por persona y por proyecto: ahora todo va en tonos neutros, como el resto del nuevo diseño.",
      "Las fichas de números (bookpoints, CV, facturación…) son tarjetas de cristal blancas; solo el dinero sigue en verde (positivo) o rojo (negativo).",
      "El calendario y los botones principales también van en blanco y negro con el naranja de KEIA.",
    ],
  },
  {
    id: "2026-11-26-12",
    fecha: "26/11/2026",
    titulo: "⏳ Avisos de novedades más largos",
    cambios: [
      "El mensaje con lo que ha cambiado en cada actualización ahora se queda 15 segundos en pantalla (antes 5), para que dé tiempo a leerlo.",
      "Si ya lo has leído, puedes tocarlo para cerrarlo antes.",
    ],
  },
  {
    id: "2026-11-26-11",
    fecha: "26/11/2026",
    titulo: "✨ Nuevo diseño de la app",
    cambios: [
      "La app estrena look: fondo cálido, paneles de cristal y el menú de arriba en forma de píldora.",
      "Cada pestaña tiene ahora una cabecera grande con su título y la cifra más importante (por ejemplo, el neto de la cuenta), que se anima al entrar.",
      "En Inicio tienes accesos rápidos para registrar horas o ir a finanzas.",
      "Todos los datos y permisos siguen igual: solo ha cambiado la apariencia.",
    ],
  },
  {
    id: "2026-11-26-10",
    fecha: "26/11/2026",
    titulo: "🛠 Arreglo en hojas de gasto",
    cambios: [
      "Naroa ya puede aprobar, rechazar y eliminar solicitudes de hoja de gasto sin que salga el aviso de permisos, y los cambios se quedan guardados.",
      "Si algo no se guarda, ahora la app avisa en vez de hacer como que se ha borrado.",
    ],
  },
  {
    id: "2026-11-26-9",
    fecha: "26/11/2026",
    titulo: "💰 Naroa, líder financiera",
    cambios: [
      "Naroa puede aprobar, rechazar, mover y borrar en Finanzas lo de todos (hojas de gasto, facturas, banco…).",
      "A ella y al admin ya no les pide la contraseña de edición en Finanzas.",
    ],
  },
  {
    id: "2026-11-26-8",
    fecha: "26/11/2026",
    titulo: "📋 Nueva plantilla de hoja de gastos",
    cambios: [
      "Al crear una hoja de gastos, ahora se genera con la plantilla oficial de KEIA (logo, colores y formato de la hoja de Excel).",
      "Incluye km por día, Peajes, Taxi, Mugi, Billetes, Dietas, Otros, itinerario, comentarios y firmas. Sale en horizontal, lista para imprimir o guardar en PDF.",
    ],
  },
  {
    id: "2026-11-26-7",
    fecha: "26/11/2026",
    titulo: "Equipo actualizado",
    cambios: [
      "Eneko Ruiz y Mario ya no salen en ninguna lista: proyectos, checkpoints, horas, equipo, actas…",
    ],
  },
  {
    id: "2026-11-26-6",
    fecha: "26/11/2026",
    titulo: "🏆 Trabajadores de la semana",
    cambios: [
      "En Inicio salen los trabajadores de la semana: más horas, más lectura y más visitas a clientes.",
      "Se reinicia cada viernes a las 9:00, igual que el contador de horas.",
    ],
  },
  {
    id: "2026-11-26-5",
    fecha: "26/11/2026",
    titulo: "Finanzas más sencillas",
    cambios: [
      "💰 Ingresos y gastos: apunta el dinero que entra y el que sale, repartido entre personas.",
      "📄 Facturas: ahora es un solo apartado y sirve solo de registro (foto o PDF).",
      "Las facturas ya no suman ni restan: lo que cuenta es lo de Ingresos y gastos.",
    ],
  },
  {
    id: "2026-11-26-4",
    fecha: "26/11/2026",
    titulo: "Nuevo: 💰 Ingresos en Finanzas",
    cambios: [
      "En Finanzas hay un apartado nuevo, 💰 Ingresos, para apuntar el dinero que ganamos.",
      "Cada ingreso se puede repartir entre personas (o todos a partes iguales).",
      "El dinero de la Action Week ya está ahí. Las facturas siguen en su sitio.",
    ],
  },
  {
    id: "2026-11-26-3",
    fecha: "26/11/2026",
    titulo: "Ver fotos en grande",
    cambios: [
      "Toca la foto de perfil de cualquier compañero para verla en grande.",
      "Para cerrarla, toca en cualquier sitio o pulsa Esc.",
      "Las fotos que subas a partir de ahora se guardan con más calidad.",
    ],
  },
  {
    id: "2026-11-26-2",
    fecha: "26/11/2026",
    titulo: "Customer Visits: cada uno lo suyo",
    cambios: [
      "En Customer Visits ya no se pueden añadir compañeros a una visita.",
      "Cada persona añade sus propias visitas, así no se suman dos veces.",
      "Las visitas que ya tenías de un compañero (↗) se quedan como estaban.",
    ],
  },
  {
    id: "2026-11-26-1",
    fecha: "26/11/2026",
    titulo: "Cambios en el equipo",
    cambios: [
      "Eneko Ruiz y Mario ya no están en KEIA: dejan de salir en Inicio y en los rankings.",
      "Shazia entra como visitante (solo puede ver, no editar), igual que Bego.",
    ],
  },
  {
    id: "2026-11-16-1",
    fecha: "16/11/2026",
    titulo: "Fotos de perfil",
    cambios: [
      "Ya puedes poner tu foto de perfil: toca tu círculo arriba a la derecha.",
      "Tu foto sale en Equipo, en los proyectos y en el resto de la app.",
      "Al actualizar la app verás aquí qué ha cambiado.",
    ],
  },
];
