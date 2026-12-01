// KEIA · Copia de facturas en Drive (Google Apps Script)
// Instalado en script.google.com con la cuenta lier.sanchez@alumni.mondragon.edu,
// proyecto "KEIA - Facturas a Drive", publicado como aplicación web (Ejecutar como: Yo,
// Acceso: Cualquier usuario). Su URL /exec está en Vercel como DRIVE_SCRIPT_URL.
// Los PDFs que se suben a la app se guardan en FINANZAS / Facturas / Facturas emitidas o
// Facturas recibidas (si alguna carpeta no existe, se crea), con el nombre de quien la subió.
// SECRETO tiene que ser igual que DRIVE_SECRET en Vercel (NO se sube a GitHub: repo público).

const CARPETA_ID = "0AEBExL2YDxRwUk9PVA";
const SECRETO = "LA_MISMA_QUE_DRIVE_SECRET_EN_VERCEL";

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
    let carpeta = DriveApp.getFolderById(CARPETA_ID);
    (d.ruta || []).forEach(function (nombre) { carpeta = subcarpeta(carpeta, nombre); });
    const blob = Utilities.newBlob(Utilities.base64Decode(d.data), "application/pdf", d.nombre);
    const file = carpeta.createFile(blob);
    if (d.descripcion) file.setDescription(d.descripcion);
    return salida({ ok: true, url: file.getUrl() });
  } catch (err) {
    return salida({ ok: false, error: String(err) });
  }
}

function salida(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
