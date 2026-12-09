// KEIA · Copia de facturas en Drive (Google Apps Script)
// Instalado en script.google.com con la cuenta lier.sanchez@alumni.mondragon.edu,
// proyecto "KEIA - Facturas a Drive", publicado como aplicación web (Ejecutar como: Yo,
// Acceso: Cualquier usuario). Su URL /exec está en Vercel como DRIVE_SCRIPT_URL.
// Facturas: FINANZAS / Facturas / Facturas emitidas o Facturas recibidas, con el nombre de quien la subió.
// Hojas de gastos aprobadas: FINANZAS / Hoja de Gastos / año / mes / <persona - mes - total> (PDF + tickets).
// Si alguna carpeta no existe, se crea.
// Google Calendar (desde dic 2026): con { accion: "calendario_eventos", cal, desde, hasta } devuelve los eventos
// del calendario de la persona (cal = su correo), y con { accion: "calendario_crear", cal, titulo, fecha, descripcion }
// crea un evento de día completo en él. Al añadir esto hay que autorizar el permiso de Calendar una vez y publicar una versión nueva
// (Implementar → Gestionar implementaciones → editar → Versión: nueva) para que la URL /exec siga siendo la misma.
// SECRETO tiene que ser igual que DRIVE_SECRET en Vercel (NO se sube a GitHub: repo público).

const CARPETA_ID = "0AEBExL2YDxRwUk9PVA";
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

// Busca una subcarpeta sin fijarse en mayúsculas, tildes ni espacios de más; si no existe, la crea
function subcarpeta(padre, nombre) {
  const norm = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
  const it = padre.getFolders();
  while (it.hasNext()) { const f = it.next(); if (norm(f.getName()) === norm(nombre)) return f; }
  return padre.createFolder(nombre);
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.secret !== SECRETO) return salida({ ok: false, error: "No autorizado" });
    if (d.accion === "calendario_eventos") return salida(calendarioEventos(d));
    if (d.accion === "calendario_crear") return salida(calendarioCrear(d));
    let carpeta = DriveApp.getFolderById(CARPETA_ID);
    (d.ruta || []).forEach(function (nombre) { carpeta = subcarpeta(carpeta, nombre); });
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
