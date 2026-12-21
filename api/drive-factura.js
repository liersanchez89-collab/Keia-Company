// Copia en el Drive compartido del equipo cada factura (PDF) que se sube a la app.
// La app lo llama justo después de subir el PDF: POST /api/drive-factura con
// { path: "facturas/...", tipo: "ingresos"|"gastos", nombre: "FACR_001" } y la sesión de quien sube.
// El archivo (foto o PDF) se guarda con el nº de la factura, el mismo que tiene su fila en el Excel. Aquí se comprueba que es del equipo,
// se descarga el PDF de Supabase Storage y se manda al Google Apps Script de la carpeta
// de Drive (variables DRIVE_SCRIPT_URL y DRIVE_SECRET en Vercel).
const SB_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET = "hoja_gasto";

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") return res.status(405).json({ error: "Solo POST" });
    if (!SB_URL || !SB_KEY) return res.status(500).json({ error: "Faltan variables de Supabase" });
    if (!process.env.DRIVE_SCRIPT_URL || !process.env.DRIVE_SECRET)
      return res.status(200).json({ ok: false, motivo: "Drive todavía no está configurado" });

    // ¿Quién lo pide? Tiene que ser del equipo (admin o miembro)
    const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    const u = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${token}` } });
    if (!u.ok) return res.status(401).json({ error: "Sesión no válida" });
    const email = String((await u.json()).email || "").toLowerCase();
    const p = await fetch(`${SB_URL}/rest/v1/perfiles?select=nombre,rol&email=eq.${encodeURIComponent(email)}`,
      { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } });
    const [yo] = p.ok ? await p.json() : [];
    if (!yo || !["admin", "miembro"].includes(yo.rol)) return res.status(403).json({ error: "Solo miembros del equipo" });

    // Solo PDFs de la carpeta de facturas
    let body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
    const path = String(body?.path || "");
    if (!/^facturas\/[\w.\-]+$/.test(path)) return res.status(400).json({ error: "Ruta no válida" });

    const f = await fetch(`${SB_URL}/storage/v1/object/${BUCKET}/${path}`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } });
    if (!f.ok) return res.status(404).json({ error: "No se encuentra la factura" });
    const ext = (path.match(/\.(pdf|jpe?g|png|heic|heif|webp)$/i) || [, "pdf"])[1].toLowerCase();
    const MIMES = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", heic: "image/heic", heif: "image/heif", webp: "image/webp" };
    const data = Buffer.from(await f.arrayBuffer()).toString("base64");

    // Carpeta: 02_FINANZAS / 02_FACTURAS / Facturas Emitidas (ingresos) o facturas recibidas (gastos)
    // (el Apps Script encuentra las carpetas aunque cambien mayúsculas, espacios o guiones bajos)
    const tipo = String(body?.tipo || "");
    if (!["ingresos", "gastos"].includes(tipo)) return res.status(400).json({ error: "Falta el tipo de factura" });
    const ruta = ["02_FINANZAS", "02_FACTURAS", tipo === "ingresos" ? "Facturas emitidas" : "Facturas recibidas"];
    // Nombre en Drive: el nº de la factura (FACR_001.pdf, FACE_001.jpg…). Sin nº: "Persona - AAAA-MM-DD - nombre original"
    const fecha = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" }); // AAAA-MM-DD
    const original = path.replace(/^facturas\/\d+_/, "");
    const numero = String(body?.nombre || "").replace(/[\u0000-\u001f]+/g, "").trim().slice(0, 80);
    const nombre = numero ? `${numero}.${ext}` : `${yo.nombre} - ${fecha} - ${original}`;
    const r = await fetch(process.env.DRIVE_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      redirect: "follow",
      body: JSON.stringify({
        secret: process.env.DRIVE_SECRET,
        ruta,
        descripcion: `Subida a la app KEIA por ${yo.nombre}`,
        archivos: [{ nombre, mime: MIMES[ext] || "application/pdf", data }],
      }),
    });
    const txt = await r.text();
    let out = {}; try { out = JSON.parse(txt); } catch { out = { error: txt.slice(0, 200) }; }
    if (!r.ok || !out.ok) return res.status(502).json({ error: out.error || `Drive ${r.status}` });
    return res.status(200).json({ ok: true, url: out.url });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: e.message });
  }
}
