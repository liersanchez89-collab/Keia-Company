// KEIA · Copia de facturas en Drive (Google Apps Script)
// Instalado en script.google.com con la cuenta lier.sanchez@alumni.mondragon.edu,
// proyecto "KEIA - Facturas a Drive", publicado como aplicación web (Ejecutar como: Yo,
// Acceso: Cualquier usuario). Su URL /exec está en Vercel como DRIVE_SCRIPT_URL.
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
// Excel de facturas (desde 16/12/2026): con { accion: "factura_excel", facturas: [...], borrar: [ids] } escribe cada factura
// emitida/recibida en el Excel (Hoja de cálculo de Google) de facturas del Drive: una fila por factura, en las columnas que
// ya tenga la hoja (se reconocen por el título: Fecha, Nº factura, Cliente/Proveedor, Concepto, Proyecto, Base, IVA, Total, PDF...).
// Si la factura ya está (por la app o porque tiene el mismo nº de factura), se actualiza su fila en vez de duplicarla.
// El Excel se busca dentro de 02_FINANZAS (nombre con "factura" o "libro"); para fijarlo, pon su ID en EXCEL_ID.
// Al actualizar el script hay que publicar una versión nueva (Implementar → Gestionar implementaciones → editar → Versión: nueva).
// SECRETO tiene que ser igual que DRIVE_SECRET en Vercel (NO se sube a GitHub: repo público).

const CARPETA_ID = "0AEBExL2YDxRwUk9PVA";
const VERSION = 3;
// ID del Excel de facturas (lo que va entre /d/ y /edit en su enlace). Vacío = buscarlo solo.
const EXCEL_ID = "";
const SECRETO = "LA_MISMA_QUE_DRIVE_SECRET_EN_VERCEL";
// Cada persona ve SU calendario: la app manda en d.cal el correo con el que ha entrado.
// El de esta cuenta se lee directamente; el de los demás solo si lo han compartido con esta cuenta
// (Google Calendar → Configuración del calendario → Compartir con determinadas personas).
const MI_CORREO = "lier.sanchez@alumni.mondragon.edu";

function calendario(d) {
  const correo = String(d.cal || "").trim().toLowerCase();
  if (!correo || correo === MI_CORREO) return CalendarApp.getDefaultCalendar();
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
const normTxt = s => String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9%]/g, "");

function buscarExcel() {
  if (EXCEL_ID) return SpreadsheetApp.openById(EXCEL_ID);
  const props = PropertiesService.getScriptProperties();
  const guardado = props.getProperty("EXCEL_FACTURAS_ID");
  if (guardado) { try { const ss = SpreadsheetApp.openById(guardado); if (!DriveApp.getFileById(guardado).isTrashed()) return ss; } catch (e) {} }
  const raiz = subcarpeta(DriveApp.getFolderById(CARPETA_ID), "02_FINANZAS");
  const hojas = [], excels = [];
  (function recorrer(carpeta, nivel) {
    const it = carpeta.getFiles();
    while (it.hasNext()) {
      const f = it.next(), n = normTxt(f.getName());
      if (n.indexOf("factur") < 0 && n.indexOf("libro") < 0) continue;
      if (f.getMimeType() === MimeType.GOOGLE_SHEETS) hojas.push(f);
      else if (/\.xlsx?$/i.test(f.getName())) excels.push(f);
    }
    if (nivel < 3) { const sub = carpeta.getFolders(); while (sub.hasNext()) recorrer(sub.next(), nivel + 1); }
  })(raiz, 0);
  hojas.sort((a, b) => b.getLastUpdated() - a.getLastUpdated());
  if (hojas.length) { props.setProperty("EXCEL_FACTURAS_ID", hojas[0].getId()); return SpreadsheetApp.open(hojas[0]); }
  if (excels.length) throw new Error("XLSX:" + excels[0].getName());
  throw new Error("SIN_EXCEL");
}

// Qué dato va en cada columna, según su título
function campoColumna(titulo, tienePct) {
  const t = normTxt(titulo);
  if (!t) return "";
  if (/^(idapp|keiaid)$/.test(t)) return "id";
  if (t.indexOf("venc") >= 0) return "";
  if (t.indexOf("fecha") === 0 || t === "dia") return "fecha";
  if (/(^|^n|^no|^num|^numero)(de)?(factura|fra)$|^factura(n|no|num|numero)?$|^numero$|^n$|^num$|^nfactura/.test(t)) return "numero";
  if (/^ref(erencia)?$/.test(t)) return "numero";
  if (t.indexOf("concepto") >= 0 || t.indexOf("detalle") >= 0) return "concepto";
  if (/cliente|proveedor|razonsocial|empresa|^nombre|emisor|receptor|descripcion|contraparte/.test(t)) return "contraparte";
  if (t.indexOf("proyecto") >= 0) return "proyecto";
  if (t.indexOf("base") >= 0) return "base";
  if (t.indexOf("iva") >= 0 || t.indexOf("impuesto") >= 0) {
    if (t.indexOf("%") >= 0 || t.indexOf("tipo") >= 0 || t.indexOf("porc") >= 0) return "ivaPct";
    if (t.indexOf("cuota") >= 0 || t.indexOf("importe") >= 0 || t.indexOf("eur") >= 0) return "cuota";
    return tienePct ? "cuota" : "ivaPct";
  }
  if (t.indexOf("total") >= 0 || t === "importe" || t === "importeeur") return "total";
  if (/pdf|enlace|link|archivo|documento|url/.test(t)) return "pdf";
  if (/subid|registrad|responsable|persona|quien|usuario|miembro/.test(t)) return "persona";
  if (/pagad|cobrad|estado/.test(t)) return "pagado";
  if (t.indexOf("trimestre") >= 0 || t === "t") return "trimestre";
  if (t === "mes") return "mes";
  if (t === "ano" || t === "anio" || t === "year") return "anio";
  if (t === "tipo" || t === "tipofactura") return "tipo";
  return "";
}

function leerCabecera(sh) {
  const filas = Math.min(10, sh.getLastRow()), cols = sh.getLastColumn();
  if (!filas || !cols) return null;
  const vals = sh.getRange(1, 1, filas, cols).getDisplayValues();
  for (let i = 0; i < vals.length; i++) {
    const tienePct = vals[i].some(v => { const t = normTxt(v); return t.indexOf("iva") >= 0 && (t.indexOf("%") >= 0 || t.indexOf("tipo") >= 0); });
    const mapa = vals[i].map(v => campoColumna(v, tienePct));
    if (mapa.filter(Boolean).length >= 3) return { fila: i + 1, mapa: mapa };
  }
  return null;
}

const CABECERA_NUEVA = {
  ingresos: ["Fecha", "Nº factura", "Cliente", "Proyecto", "Base imponible", "IVA %", "Cuota IVA", "Total", "Cobrada", "Subida por", "PDF"],
  gastos: ["Fecha", "Nº factura", "Proveedor", "Concepto", "Proyecto", "Base imponible", "IVA %", "Cuota IVA", "Total", "Pagada", "Subida por", "PDF"],
};

// Hoja donde va cada tipo: la que se llame "emitidas"/"ingresos" o "recibidas"/"gastos"; si solo hay una con cabecera, esa.
function hojaPara(ss, tipo) {
  const claves = tipo === "ingresos" ? ["emitid", "ingres", "venta"] : ["recibid", "gasto", "compra"];
  const todas = ss.getSheets();
  const nombre = sh => normTxt(sh.getName());
  let sh = todas.filter(x => claves.some(c => nombre(x).indexOf(c) >= 0))[0];
  if (sh) {
    let cab = leerCabecera(sh);
    if (!cab) { sh.getRange(1, 1, 1, CABECERA_NUEVA[tipo].length).setValues([CABECERA_NUEVA[tipo]]).setFontWeight("bold"); cab = leerCabecera(sh); }
    return { sh: sh, cab: cab, mixta: false };
  }
  const otrasClaves = tipo === "ingresos" ? ["recibid", "gasto", "compra"] : ["emitid", "ingres", "venta"];
  const conCab = todas.filter(x => !otrasClaves.some(c => nombre(x).indexOf(c) >= 0)).map(x => ({ sh: x, cab: leerCabecera(x) })).filter(x => x.cab);
  const hayDelOtro = todas.some(x => otrasClaves.some(c => nombre(x).indexOf(c) >= 0));
  if (conCab.length && !hayDelOtro) return { sh: conCab[0].sh, cab: conCab[0].cab, mixta: true }; // una sola hoja para todo
  sh = ss.insertSheet(tipo === "ingresos" ? "Facturas emitidas" : "Facturas recibidas");
  sh.getRange(1, 1, 1, CABECERA_NUEVA[tipo].length).setValues([CABECERA_NUEVA[tipo]]).setFontWeight("bold");
  sh.setFrozenRows(1);
  return { sh: sh, cab: leerCabecera(sh), mixta: false };
}

function aFecha(f) {
  const m = String(f || "").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : (f || "");
}
function aNum(x) {
  const s = String(x == null ? "" : x).trim().replace(/\s|€/g, "");
  if (!s) return "";
  const t = s.indexOf(",") >= 0 && s.indexOf(".") >= 0 ? s.replace(/\./g, "").replace(",", ".") : s.replace(",", ".");
  const n = parseFloat(t);
  return isNaN(n) ? "" : Math.round(n * 100) / 100;
}
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

function valorCampo(campo, f, tipo, mixta, actual) {
  const base = aNum(f.base), total = aNum(f.total), pct = parseFloat(String(f.iva || "").replace("%", ""));
  const fecha = aFecha(f.fecha);
  const emit = tipo === "ingresos";
  switch (campo) {
    case "fecha": return fecha;
    case "numero": return emit ? (f.ref || "") : (f.num_factura || "");
    case "concepto": return emit ? (f.descripcion || "") : (f.ref || "");
    case "contraparte": return f.descripcion || "";
    case "proyecto": return f.proyecto || "";
    case "base": return f.signo === "-" && base !== "" ? -base : base;
    case "ivaPct": return isNaN(pct) ? (f.iva || "") : pct / 100;
    case "cuota": return base !== "" && total !== "" ? Math.round((total - base) * 100) / 100 * (f.signo === "-" ? -1 : 1) : "";
    case "total": return f.signo === "-" && total !== "" ? -total : total;
    case "pdf": return f.pdf || "";
    case "persona": return actual || f.persona || ""; // se queda quien la subió primero
    case "pagado": return f.pagado ? "Sí" : "No";
    case "trimestre": return fecha instanceof Date ? (Math.floor(fecha.getMonth() / 3) + 1) + "T" : "";
    case "mes": return fecha instanceof Date ? MESES[fecha.getMonth()] : "";
    case "anio": return fecha instanceof Date ? fecha.getFullYear() : "";
    case "tipo": return emit ? "Emitida" : "Recibida";
    case "id": return String(f.id);
  }
  return undefined;
}

function filaDeFactura(sh, cab, f, tipo) {
  const clave = "keia_" + tipo + "_" + f.id;
  const md = sh.createDeveloperMetadataFinder().withKey("keia_factura").withValue(clave).find();
  for (let i = 0; i < md.length; i++) {
    const r = md[i].getLocation().getRow();
    if (r && r.getRow() > cab.fila) return { fila: r.getRow(), md: md[i] };
  }
  // Sin marca: buscar por ID app o por nº de factura (para no duplicar las que ya se metieron a mano)
  const ultima = sh.getLastRow();
  if (ultima <= cab.fila) return null;
  const idCol = cab.mapa.indexOf("id"), numCol = cab.mapa.indexOf("numero");
  const numero = tipo === "ingresos" ? f.ref : f.num_factura;
  const buscar = (col, valor) => {
    if (col < 0 || !valor) return 0;
    const vals = sh.getRange(cab.fila + 1, col + 1, ultima - cab.fila, 1).getDisplayValues();
    for (let i = 0; i < vals.length; i++) if (normTxt(vals[i][0]) === normTxt(valor)) return cab.fila + 1 + i;
    return 0;
  };
  const r = buscar(idCol, String(f.id)) || buscar(numCol, numero);
  return r ? { fila: r, md: null } : null;
}

function facturaExcel(d) {
  const ss = buscarExcel();
  const hechas = [];
  const lista = d.facturas || [];
  ["ingresos", "gastos"].forEach(function (tipo) {
    const delTipo = lista.filter(f => f.tipo === tipo);
    const borrar = (d.borrar || []).filter(b => b.tipo === tipo);
    if (!delTipo.length && !borrar.length) return;
    const h = hojaPara(ss, tipo);
    if (!h.cab) throw new Error("No encuentro la fila de títulos en la hoja " + h.sh.getName());
    const ncol = h.cab.mapa.length;
    delTipo.forEach(function (f) {
      const donde = filaDeFactura(h.sh, h.cab, f, tipo);
      const fila = donde ? donde.fila : Math.max(h.sh.getLastRow(), h.cab.fila) + 1;
      const actual = donde ? h.sh.getRange(fila, 1, 1, ncol).getValues()[0] : new Array(ncol).fill("");
      const nueva = h.cab.mapa.map(function (campo, i) {
        if (!campo) return actual[i];
        if (campo === "tipo" && !h.mixta && actual[i] === "") return actual[i];
        const v = valorCampo(campo, f, tipo, h.mixta, campo === "persona" ? actual[i] : "");
        return v === undefined ? actual[i] : v;
      });
      h.sh.getRange(fila, 1, 1, ncol).setValues([nueva]);
      h.cab.mapa.forEach(function (campo, i) {
        const c = h.sh.getRange(fila, i + 1);
        if (campo === "fecha") c.setNumberFormat("dd/mm/yyyy");
        if (campo === "base" || campo === "cuota" || campo === "total") c.setNumberFormat("#,##0.00 €");
        if (campo === "ivaPct" && typeof nueva[i] === "number") c.setNumberFormat("0%");
      });
      if (!donde || !donde.md) h.sh.getRange(fila + ":" + fila).addDeveloperMetadata("keia_factura", "keia_" + tipo + "_" + f.id);
      hechas.push(f.id);
    });
    borrar.forEach(function (b) {
      const md = h.sh.createDeveloperMetadataFinder().withKey("keia_factura").withValue("keia_" + tipo + "_" + b.id).find();
      if (md.length && md[0].getLocation().getRow()) h.sh.deleteRow(md[0].getLocation().getRow().getRow());
    });
  });
  return { ok: true, hechas: hechas, url: ss.getUrl() };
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
    if (String(err).indexOf("XLSX:") >= 0) return salida({ ok: false, error: "XLSX", archivo: String(err).split("XLSX:")[1] });
    if (String(err).indexOf("SIN_EXCEL") >= 0) return salida({ ok: false, error: "SIN_EXCEL" });
    return salida({ ok: false, error: String(err) });
  }
}

function salida(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
