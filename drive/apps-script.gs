// KEIA · Copia de facturas en Drive (Google Apps Script)
// Instalado en script.google.com con la cuenta lier.sanchez@alumni.mondragon.edu,
// proyecto "KEIA - Facturas a Drive", publicado como aplicación web (Ejecutar como: Yo,
// Acceso: Cualquier usuario). Su URL /exec está en Vercel como DRIVE_SCRIPT_URL.
// Para que lo puedan editar y publicar varias personas, el proyecto se puede mover a la unidad compartida del equipo
// (Drive → clic derecho en el proyecto → Organizar → Mover). Se ejecuta con la cuenta de quien publica la versión.
// Facturas: 02_FINANZAS / 02_FACTURAS / Facturas Emitidas o facturas recibidas, con el nombre de quien la subió.
// Hojas de gastos aprobadas (desde 10/12/2026): 02Finanzas / 03hoja de gastos / año / mes / <persona que la creó>,
// todo en PDF: la hoja y cada ticket por separado.
// Las carpetas se buscan sin fijarse en mayúsculas, tildes, espacios, puntos o guiones ("02 Finanzas", "02. FINANZAS"
// y "02Finanzas" son la misma); si no existe ninguna parecida, se crea.
// { accion: "version" } devuelve la versión del script: la app la comprueba antes de guardar hojas.
// Google Calendar (desde dic 2026): con { accion: "calendario_eventos", cal, desde, hasta } devuelve los eventos
// del calendario de la persona (cal = su correo), y con { accion: "calendario_crear", cal, titulo, fecha, descripcion }
// crea un evento de día completo en él. Al añadir esto hay que autorizar el permiso de Calendar una vez y publicar una versión nueva
// (Implementar → Gestionar implementaciones → editar → Versión: nueva) para que la URL /exec siga siendo la misma.
// Excel de facturas (desde 16/12/2026; plantillas mensuales desde 18/12/2026): con { accion: "factura_excel", facturas: [...], borrar: [...] }
// escribe cada factura recibida en "REGISTRO DE FACTURAS RECIBIDAS <año>" (carpeta Facturas recibidas) y cada emitida en
// "REGISTRO DE FACTURAS EMITIDAS <año>" (carpeta Facturas emitidas / libro), en la hoja del mes de su fecha. Detalle más abajo.
// Al actualizar el script hay que publicar una versión nueva (Implementar → Gestionar implementaciones → editar → Versión: nueva).
// SECRETO tiene que ser igual que DRIVE_SECRET en Vercel (NO se sube a GitHub: repo público).

const CARPETA_ID = "0AEBExL2YDxRwUk9PVA";
const VERSION = 5;
const SECRETO = "LA_MISMA_QUE_DRIVE_SECRET_EN_VERCEL";
// Cada persona ve SU calendario: la app manda en d.cal el correo con el que ha entrado.
// El de esta cuenta se lee directamente; el de los demás solo si lo han compartido con esta cuenta
// (Google Calendar → Configuración del calendario → Compartir con determinadas personas).
// «Esta cuenta» es la de quien publicó la versión actual del script (puede ser Lier o Asier si el script está en la unidad compartida).
const MI_CORREO = () => String(Session.getEffectiveUser().getEmail() || "").toLowerCase();

function calendario(d) {
  const correo = String(d.cal || "").trim().toLowerCase();
  if (!correo || correo === MI_CORREO()) return CalendarApp.getDefaultCalendar();
  let cal = null;
  try { cal = CalendarApp.getCalendarById(correo); } catch (e) { cal = null; }
  if (!cal) throw new Error("SIN_ACCESO");
  return cal;
}

function calendarioEventos(d) {
  const desde = new Date(d.desde), hasta = new Date(d.hasta);
  if (isNaN(desde) || isNaN(hasta) || hasta - desde > 400 * 864e5) return { ok: false, error: "Fechas no válidas" };
  const tz = Session.getScriptTimeZone();
  const eventos = calendario(d).getEvents(desde, hasta).map(function (ev) {
    const todo = ev.isAllDayEvent();
    return {
      id: ev.getId() + "_" + ev.getStartTime().getTime(),
      titulo: ev.getTitle() || "(Sin título)",
      todoElDia: todo,
      // Día completo: fechas AAAA-MM-DD (el fin es exclusivo). Con hora: ISO.
      inicio: todo ? Utilities.formatDate(ev.getAllDayStartDate(), tz, "yyyy-MM-dd") : ev.getStartTime().toISOString(),
      fin: todo ? Utilities.formatDate(ev.getAllDayEndDate(), tz, "yyyy-MM-dd") : ev.getEndTime().toISOString(),
      lugar: ev.getLocation() || "",
    };
  });
  return { ok: true, eventos: eventos };
}

function calendarioCrear(d) {
  const titulo = String(d.titulo || "").slice(0, 300);
  if (!titulo || !/^\d{4}-\d{2}-\d{2}$/.test(String(d.fecha))) return { ok: false, error: "Falta título o fecha" };
  const p = d.fecha.split("-").map(Number);
  const ev = calendario(d).createAllDayEvent(titulo, new Date(p[0], p[1] - 1, p[2]),
    { description: String(d.descripcion || "").slice(0, 2000) });
  return { ok: true, id: ev.getId() };
}

// Busca una subcarpeta parecida (sin mayúsculas, tildes, espacios ni signos); si no existe, la crea.
// Primero el nombre igual; si no (y no se pide exacta), una que empiece o acabe igual ("11 Noviembre" vale para "Noviembre").
function subcarpeta(padre, nombre, soloExacta) {
  const norm = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const buscado = norm(nombre);
  const todas = [];
  const it = padre.getFolders();
  while (it.hasNext()) todas.push(it.next());
  const igual = todas.filter(f => norm(f.getName()) === buscado)[0];
  if (igual) return igual;
  if (!soloExacta && buscado.length >= 4) {
    const parecida = todas.filter(f => { const n = norm(f.getName()); return n.endsWith(buscado) || n.startsWith(buscado); })[0];
    if (parecida) return parecida;
  }
  return padre.createFolder(nombre);
}


// ───────────── Excel de facturas ─────────────
// Hay DOS Excel (Hojas de cálculo de Google), cada uno con su plantilla:
//   · Recibidas: 02_FINANZAS / 02_FACTURAS / Facturas recibidas / "REGISTRO DE FACTURAS RECIBIDAS <año>"
//   · Emitidas:  02_FINANZAS / 02_FACTURAS / Facturas emitidas / libro / "REGISTRO DE FACTURAS EMITIDAS <año>"
// Cada uno tiene una hoja por mes (Enero…Diciembre) con los títulos en la fila 6:
//   Recibidas: Nº factura · Fecha · Proveedor · Categoría · Tipo operación · Base imponible · % IVA · Cuota IVA · Total factura · Estado · Fecha de pago
//   Emitidas:  Nº factura · Fecha · Cliente · Tipo operación · Base imponible · % IVA · Cuota IVA · Total factura · Estado · Fecha de cobro
// La factura va a la hoja del mes de su fecha, en la primera fila libre. Solo se escriben las columnas "azules":
// Cuota IVA y Total factura son fórmulas de la plantilla y no se tocan (si una fila no las tiene, se ponen).
// En recibidas, «Nº factura» es el nº de registro de la app (FACR_001, FACR_002…); el nº del proveedor,
// concepto, proyecto, PDF y quién la subió van en una nota en la celda del Nº factura. Categoría, tipo de operación
// y fecha de pago/cobro que la app no conozca (facturas antiguas) no borran lo que ya se haya puesto a mano.
// Cada fila lleva una marca invisible (keia_factura) para actualizarla en vez de duplicarla; si cambia la fecha
// a otro mes, la fila vieja se vacía y se escribe en el mes nuevo. Al borrar en la app, la fila se vacía
// (no se borra, para no mover los totales de la derecha).
const normTxt = s => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9%]/g, "");
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

// Carpeta hija con nombre parecido (sin crearla)
function buscarCarpeta(padre, nombre) {
  const b = normTxt(nombre), todas = [];
  const it = padre.getFolders();
  while (it.hasNext()) todas.push(it.next());
  return todas.filter(f => normTxt(f.getName()) === b)[0]
    || todas.filter(f => { const n = normTxt(f.getName()); return n.startsWith(b) || n.endsWith(b); })[0] || null;
}

// Excel de un tipo ("ingresos" = emitidas, "gastos" = recibidas) y un año
function excelDe(tipo, anio) {
  const clave = tipo === "ingresos" ? "emitid" : "recibid";
  const props = PropertiesService.getScriptProperties(), prop = "EXCEL_" + tipo + "_" + anio;
  const guardado = props.getProperty(prop);
  if (guardado) { try { if (!DriveApp.getFileById(guardado).isTrashed()) return SpreadsheetApp.openById(guardado); } catch (e) {} }
  let c = DriveApp.getFolderById(CARPETA_ID);
  ["02_FINANZAS", "02_FACTURAS"].forEach(n => { if (c) c = buscarCarpeta(c, n); });
  if (c) c = buscarCarpeta(c, tipo === "ingresos" ? "Facturas emitidas" : "Facturas recibidas") || c;
  if (!c) throw new Error("No encuentro la carpeta 02_FINANZAS / 02_FACTURAS en el Drive");
  const encontrados = [];
  (function recorrer(carpeta, nivel) {
    const it = carpeta.getFilesByType(MimeType.GOOGLE_SHEETS);
    while (it.hasNext()) {
      const f = it.next(), n = normTxt(f.getName());
      if (n.indexOf(clave) >= 0 && n.indexOf(String(anio)) >= 0) encontrados.push(f);
    }
    if (nivel < 3) { const sub = carpeta.getFolders(); while (sub.hasNext()) recorrer(sub.next(), nivel + 1); }
  })(c, 0);
  if (!encontrados.length) return null;
  encontrados.sort((a, b) => b.getLastUpdated() - a.getLastUpdated());
  props.setProperty(prop, encontrados[0].getId());
  return SpreadsheetApp.open(encontrados[0]);
}

// Qué dato va en cada columna de la plantilla, según su título
function campoPlantilla(titulo) {
  const t = normTxt(titulo);
  if (t === "nfactura" || t === "numerofactura" || t === "nofactura") return "numero";
  if (t === "fecha" || t === "fechafactura") return "fecha";
  if (t === "proveedor" || t === "cliente") return "contraparte";
  if (t === "categoria") return "categoria";
  if (t.indexOf("tipooperacion") === 0 || t === "tipodeoperacion") return "tipoOp";
  if (t.indexOf("base") === 0) return "base";
  if (t === "%iva" || t === "tipoiva") return "ivaPct";
  if (t === "cuotaiva") return "cuota";
  if (t.indexOf("total") === 0) return "total";
  if (t === "estado") return "estado";
  if (/^fecha(de)?(pago|cobro)$/.test(t)) return "fechaPago";
  return "";
}

// Fila de títulos de una hoja de mes: { fila, col: { campo: nº de columna (1…) }, ncol }
function cabeceraMes(sh) {
  const vals = sh.getRange(1, 1, Math.min(15, sh.getMaxRows()), Math.min(20, sh.getMaxColumns())).getDisplayValues();
  for (let i = 0; i < vals.length; i++) {
    const fila = vals[i];
    if (normTxt(fila[0]) !== "nfactura" && !fila.some(v => normTxt(v) === "nfactura")) continue;
    const col = {}; let ncol = 0;
    for (let j = 0; j < fila.length; j++) {
      if (!String(fila[j]).trim()) { if (ncol) break; else continue; }
      const campo = campoPlantilla(fila[j]);
      if (campo && !col[campo]) col[campo] = j + 1;
      ncol = j + 1;
    }
    if (col.numero && col.fecha) return { fila: i + 1, col: col, ncol: ncol };
  }
  return null;
}

// Fechas como las guarda la app: DD/MM/AAAA (también D-M-AA, D.M.AAAA o AAAA-MM-DD)
// Las fechas se crean a las 12:00: si la zona horaria del script no es la del Excel (Madrid),
// a medianoche el Excel mostraría el día anterior (pasó el 22/12/2026: 10/11 salía 09/11).
function aFecha(f) {
  const s = String(f || "").trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12);
  m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2}|\d{4})$/);
  if (!m) return null;
  const anio = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  const d = new Date(anio, Number(m[2]) - 1, Number(m[1]), 12);
  return d.getMonth() === Number(m[2]) - 1 ? d : null; // 31/02 no vale
}
function aNum(x) {
  const s = String(x == null ? "" : x).trim().replace(/\s|€/g, "");
  if (!s) return "";
  const t = s.indexOf(",") >= 0 && s.indexOf(".") >= 0 ? s.replace(/\./g, "").replace(",", ".") : s.replace(",", ".");
  const n = parseFloat(t);
  return isNaN(n) ? "" : Math.round(n * 100) / 100;
}

// Valores de las columnas azules para una factura ("" = la app no lo sabe)
function valoresFactura(f, tipo) {
  const emit = tipo === "ingresos";
  const base = aNum(f.base), pct = parseFloat(String(f.iva || "").replace(",", ".").replace("%", ""));
  const estadosOk = emit ? ["Pendiente", "Cobrada", "Vencida", "Anulada"] : ["Pendiente", "Pagada", "Vencida", "Anulada"];
  return {
    numero: emit ? (f.ref || "") : (f.num_registro || f.num_factura || ""),
    fecha: aFecha(f.fecha) || "",
    contraparte: f.descripcion || "",
    categoria: emit ? "" : (f.categoria || ""),
    tipoOp: f.tipo_operacion || "",
    base: base === "" ? "" : (f.signo === "-" ? -Math.abs(base) : base),
    ivaPct: isNaN(pct) ? "" : Math.round(pct * 10) / 1000,
    estado: estadosOk.indexOf(f.estado) >= 0 ? f.estado : "Pendiente",
    fechaPago: aFecha(f.fecha_pago) || "",
  };
}
// Si la app no manda estos datos (facturas antiguas), se respeta lo que ya haya en el Excel
const SI_VACIO_SE_RESPETA = ["categoria", "tipoOp", "fechaPago"];
const TIPO_OP_DEFECTO = { ingresos: "Venta interior", gastos: "Compra interior" };

function notaFactura(f, tipo) {
  return [
    tipo === "gastos" && f.num_factura ? "Nº de factura del proveedor: " + f.num_factura : "",
    tipo === "gastos" && f.ref ? "Concepto: " + f.ref : "",
    f.proyecto ? "Proyecto: " + f.proyecto : "",
    f.pdf ? "PDF: " + f.pdf : "",
    "Apuntada desde la app KEIA" + (f.persona ? " por " + f.persona : ""),
  ].filter(Boolean).join("\n");
}

const COLS_AZULES = ["numero", "fecha", "contraparte", "categoria", "tipoOp", "base", "ivaPct", "estado", "fechaPago"];
const FORMATOS = { fecha: "dd/mm/yyyy", fechaPago: "dd/mm/yyyy", base: "#,##0.00 €", ivaPct: "0.0%" };

// Vacía una fila de factura (solo las columnas azules: las fórmulas se quedan)
function vaciarFila(sh, cab, fila) {
  COLS_AZULES.forEach(c => { if (cab.col[c]) sh.getRange(fila, cab.col[c]).clearContent(); });
  sh.getRange(fila, cab.col.numero).clearNote();
}

// Primera fila libre debajo de los títulos (sin Nº, fecha, proveedor/cliente ni base)
function filaLibre(sh, cab, ocupadas) {
  const n = sh.getMaxRows() - cab.fila;
  const vals = sh.getRange(cab.fila + 1, 1, n, cab.ncol).getValues();
  const mirar = ["numero", "fecha", "contraparte", "base"].filter(c => cab.col[c]).map(c => cab.col[c] - 1);
  for (let i = 0; i < vals.length; i++) {
    const fila = cab.fila + 1 + i;
    if (ocupadas[fila]) continue;
    if (mirar.every(j => vals[i][j] === "" || vals[i][j] === null)) return fila;
  }
  sh.insertRowsAfter(sh.getMaxRows(), 50);
  return cab.fila + 1 + n;
}

// Todas las marcas keia_factura de un Excel, de una vez: { clave: { sh, fila, md } }
function marcasDe(ss) {
  const out = {};
  ss.createDeveloperMetadataFinder().withKey("keia_factura").find().forEach(function (md) {
    const r = md.getLocation().getRow();
    if (r) out[md.getValue()] = { sh: r.getSheet(), fila: r.getRow(), md: md };
  });
  return out;
}
const filasMarcadas = (marcas, sh) => {
  const o = {};
  Object.keys(marcas).forEach(k => { if (marcas[k].sh.getSheetId() === sh.getSheetId()) o[marcas[k].fila] = k; });
  return o;
};

function escribirFactura(ss, marcas, f, tipo) {
  const fecha = aFecha(f.fecha);
  if (!fecha) return "sin fecha válida";
  const sh = ss.getSheets().filter(x => normTxt(x.getName()) === normTxt(MESES[fecha.getMonth()]))[0];
  if (!sh) return "no hay hoja «" + MESES[fecha.getMonth()] + "» en " + ss.getName();
  const cab = cabeceraMes(sh);
  if (!cab) return "no encuentro la fila de títulos en la hoja " + sh.getName();
  const clave = "keia_" + tipo + "_" + f.id;
  const v = valoresFactura(f, tipo);
  const ocupadas = filasMarcadas(marcas, sh);

  let fila = 0;
  const marca = marcas[clave];
  if (marca) {
    if (marca.sh.getSheetId() === sh.getSheetId() && marca.fila > cab.fila) fila = marca.fila;
    else { // cambió de mes: se vacía la fila vieja
      const cabVieja = cabeceraMes(marca.sh);
      if (cabVieja && marca.fila > cabVieja.fila) vaciarFila(marca.sh, cabVieja, marca.fila);
      marca.md.remove();
      delete marcas[clave];
    }
  }
  // Metida antes a mano con el mismo nº (y mismo proveedor/cliente): se actualiza esa fila en vez de duplicarla
  if (!fila && v.numero && cab.col.numero) {
    const n = sh.getMaxRows() - cab.fila;
    const vals = sh.getRange(cab.fila + 1, 1, n, cab.ncol).getDisplayValues();
    for (let i = 0; i < vals.length; i++) {
      const r = cab.fila + 1 + i, num = normTxt(vals[i][cab.col.numero - 1]);
      const contra = cab.col.contraparte ? normTxt(vals[i][cab.col.contraparte - 1]) : "";
      if (num && num === normTxt(v.numero) && !ocupadas[r] && (!contra || !v.contraparte || contra === normTxt(v.contraparte))) { fila = r; break; }
    }
  }
  if (!fila) fila = filaLibre(sh, cab, ocupadas);

  // Una sola escritura para toda la fila: columnas azules con su valor, las demás (fórmulas) como estaban
  const rango = sh.getRange(fila, 1, 1, cab.ncol);
  const actual = rango.getValues()[0], formulas = rango.getFormulas()[0], formatos = rango.getNumberFormats()[0];
  const campoDe = {};
  Object.keys(cab.col).forEach(c => { campoDe[cab.col[c] - 1] = c; });
  const fila1 = actual.map(function (val, i) {
    const c = campoDe[i];
    if (formulas[i]) return formulas[i];
    if (!c || COLS_AZULES.indexOf(c) < 0) return val;
    let nuevo = v[c];
    if (nuevo === "" && SI_VACIO_SE_RESPETA.indexOf(c) >= 0 && val !== "") nuevo = val;
    if (nuevo === "" && c === "tipoOp") nuevo = TIPO_OP_DEFECTO[tipo];
    return nuevo;
  });
  // Cuota IVA y Total, por si la fila no tiene las fórmulas (con comas: así las pide Apps Script)
  const L = n => sh.getRange(1, n).getA1Notation().replace(/\d+/g, "");
  if (cab.col.cuota && cab.col.base && cab.col.ivaPct && !formulas[cab.col.cuota - 1]) {
    const b = L(cab.col.base) + fila, p = L(cab.col.ivaPct) + fila;
    fila1[cab.col.cuota - 1] = '=IF(OR(' + b + '="",' + p + '=""),"",ROUND(' + b + '*' + p + ',2))';
  }
  if (cab.col.total && cab.col.cuota && cab.col.base && !formulas[cab.col.total - 1]) {
    const b = L(cab.col.base) + fila, q = L(cab.col.cuota) + fila;
    fila1[cab.col.total - 1] = '=IF(' + q + '="","",' + b + '+' + q + ')';
  }
  rango.setValues([fila1]);
  rango.setNumberFormats([formatos.map((fmt, i) => FORMATOS[campoDe[i]] || fmt)]);
  sh.getRange(fila, cab.col.numero).setNote(notaFactura(f, tipo));
  if (!marcas[clave]) {
    const md = sh.getRange(fila + ":" + fila).addDeveloperMetadata("keia_factura", clave);
    marcas[clave] = { sh: sh, fila: fila, md: md };
  }
  return "";
}

function borrarFactura(ss, marcas, id, tipo) {
  const clave = "keia_" + tipo + "_" + id, marca = marcas[clave];
  if (!marca) return;
  const cab = cabeceraMes(marca.sh);
  if (cab && marca.fila > cab.fila) vaciarFila(marca.sh, cab, marca.fila);
  marca.md.remove();
  delete marcas[clave];
}

function facturaExcel(d) {
  const hechas = [], saltadas = [], urls = {};
  const libros = {}; // tipo+año → { ss, marcas } o null
  const libro = (tipo, anio) => {
    const k = tipo + anio;
    if (!(k in libros)) { const ss = excelDe(tipo, anio); libros[k] = ss ? { ss: ss, marcas: marcasDe(ss) } : null; }
    return libros[k];
  };
  (d.facturas || []).forEach(function (f) {
    const fecha = aFecha(f.fecha);
    if (!fecha) { saltadas.push({ id: f.id, motivo: "sin fecha válida" }); return; }
    const anio = fecha.getFullYear(), L = libro(f.tipo, anio);
    if (!L) { saltadas.push({ id: f.id, motivo: "no hay Excel de facturas " + (f.tipo === "ingresos" ? "emitidas " : "recibidas ") + anio }); return; }
    // Si estaba apuntada en el Excel de otro año (le cambiaron la fecha), se vacía allí
    [anio - 1, anio + 1].forEach(a => { const o = libro(f.tipo, a); if (o) borrarFactura(o.ss, o.marcas, f.id, f.tipo); });
    const error = escribirFactura(L.ss, L.marcas, f, f.tipo);
    if (error) saltadas.push({ id: f.id, motivo: error });
    else { hechas.push(f.id); urls[f.tipo] = L.ss.getUrl(); }
  });
  (d.borrar || []).forEach(function (b) {
    const anio = new Date().getFullYear();
    [anio - 1, anio, anio + 1].forEach(a => { const o = libro(b.tipo, a); if (o) borrarFactura(o.ss, o.marcas, b.id, b.tipo); });
  });
  if (!hechas.length && saltadas.length)
    return { ok: false, error: "No se ha apuntado ninguna: " + saltadas.map(s => s.motivo).filter((m, i, a) => a.indexOf(m) === i).join("; "), saltadas: saltadas };
  return { ok: true, hechas: hechas, saltadas: saltadas, url: urls.gastos || urls.ingresos || "", urls: urls };
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.secret !== SECRETO) return salida({ ok: false, error: "No autorizado" });
    if (d.accion === "calendario_eventos") return salida(calendarioEventos(d));
    if (d.accion === "calendario_crear") return salida(calendarioCrear(d));
    if (d.accion === "version") return salida({ ok: true, version: VERSION });
    if (d.accion === "factura_excel") {
      const lock = LockService.getScriptLock(); lock.waitLock(25000); // dos subidas a la vez no pisan la misma fila
      try { return salida(facturaExcel(d)); } finally { lock.releaseLock(); }
    }
    let carpeta = DriveApp.getFolderById(CARPETA_ID);
    // d.exactaDesde: a partir de ese nivel la carpeta tiene que llamarse igual (p. ej. la de la persona,
    // para que "Asier" no acabe en la de "Asier Garcia")
    const desde = typeof d.exactaDesde === "number" ? d.exactaDesde : 99;
    (d.ruta || []).forEach(function (nombre, i) { carpeta = subcarpeta(carpeta, nombre, i >= desde); });
    // Formato antiguo (facturas): un solo PDF en d.data. Nuevo: lista d.archivos
    const archivos = d.archivos || [{ nombre: d.nombre, mime: "application/pdf", data: d.data }];
    let url = "";
    archivos.forEach(function (a) {
      const blob = a.html
        ? Utilities.newBlob(a.html, "text/html", "hoja.html").getAs("application/pdf").setName(a.nombre) // HTML → PDF
        : Utilities.newBlob(Utilities.base64Decode(a.data), a.mime || "application/pdf", a.nombre);
      const file = carpeta.createFile(blob);
      if (d.descripcion) file.setDescription(d.descripcion);
      if (!url) url = file.getUrl();
    });
    return salida({ ok: true, url: url, carpeta: carpeta.getUrl() });
  } catch (err) {
    if (String(err).indexOf("SIN_ACCESO") >= 0) return salida({ ok: false, error: "SIN_ACCESO" });
    return salida({ ok: false, error: String(err) });
  }
}

function salida(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Para dar permiso de Hojas de cálculo: ejecutar esta función desde el editor con la cuenta que publica la app
// y marcar TODAS las casillas en la pantalla de permisos. Solo lee el nombre del Excel de recibidas; no cambia nada.
function probarPermisos() {
  const nombre = SpreadsheetApp.openById("1eQENknu8QbesVP0k0D-d8i-MKwjtf0uLoRRO0ce6EUw").getName();
  Logger.log("Permiso OK, puedo abrir: " + nombre);
}
