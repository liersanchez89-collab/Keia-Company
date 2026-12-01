// Guarda en el Drive del equipo cada hoja de gastos cuando la líder financiera (o un admin) la aprueba.
// Lo llama la app justo después de aprobarla: POST /api/drive-hoja?id=<id de la solicitud> con la sesión
// de quien aprueba. En Drive se crea FINANZAS / Hoja de Gastos / <año> / <mes> / <Nombre - mes - total> con:
//   · la hoja en PDF (Google convierte el HTML de la hoja)
//   · cada ticket/justificante tal cual se subió
// Cada hoja se guarda una sola vez (marca drive_hoja|<id> en audit_progress).
export const config = { maxDuration: 60 };

const SB_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET = "hoja_gasto";

async function sb(path, opts = {}) {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, {
    ...opts,
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json", ...(opts.headers || {}) },
  });
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${await r.text()}`);
  return r.status === 204 ? null : r.json();
}

const eur = n => (Number(n) || 0).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
const limpio = s => String(s || "").replace(/[\\/:*?"<>|#]+/g, "-").replace(/\s+/g, " ").trim();
const fechaMadrid = d => new Date(d).toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" }); // AAAA-MM-DD
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
// Mes de los gastos (no el día en que se envió o aprobó): fecha de inicio de la hoja, si no el primer día
// con gastos, si no la fecha de fin; y si no hay ninguna, el día en que se envió
function mesDeLaHoja(d, creada) {
  const dias = (Array.isArray(d.dias) ? d.dias : []).map(x => x && x.fecha).filter(Boolean).sort();
  for (const f of [d.fecha_ini, dias[0], d.fecha_fin]) {
    const m = String(f || "").match(/^(\d{4})-(\d{1,2})/);
    if (m && +m[2] >= 1 && +m[2] <= 12) return { anio: m[1], mes: MESES[+m[2] - 1] };
  }
  const f = fechaMadrid(creada || Date.now());
  return { anio: f.slice(0, 4), mes: MESES[+f.slice(5, 7) - 1] };
}

export default async function handler(req, res) {
  let marca = null;
  try {
    if (req.method !== "POST") return res.status(405).json({ error: "Solo POST" });
    if (!SB_URL || !SB_KEY) return res.status(500).json({ error: "Faltan variables de Supabase" });
    if (!process.env.DRIVE_SCRIPT_URL || !process.env.DRIVE_SECRET)
      return res.status(200).json({ ok: false, motivo: "Drive todavía no está configurado" });

    // ¿Quién lo pide? Tiene que ser admin o líder financiera
    const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    const u = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${token}` } });
    if (!u.ok) return res.status(401).json({ error: "Sesión no válida" });
    const email = String((await u.json()).email || "").toLowerCase();
    const [yo] = await sb(`perfiles?select=nombre,rol,finanzas&email=eq.${encodeURIComponent(email)}`);
    if (!yo || !(yo.rol === "admin" || yo.finanzas)) return res.status(403).json({ error: "Solo la líder financiera o un admin" });

    // La hoja tiene que existir y estar aprobada
    const id = parseInt(req.query?.id, 10);
    if (!id) return res.status(400).json({ error: "Falta el id" });
    const [hoja] = await sb(`solicitudes_hoja_gasto?select=id,estado,datos,created_at&id=eq.${id}`);
    if (!hoja || hoja.estado !== "aprobada") return res.status(409).json({ error: "La hoja no está aprobada" });

    // Una sola vez por hoja (si falla Drive, se quita la marca para poder reintentar)
    const m = await sb("audit_progress?on_conflict=key", {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
      body: JSON.stringify({ key: `drive_hoja|${id}`, val: { por: yo.nombre, cuando: new Date().toISOString() } }),
    });
    if (!m?.length) return res.status(200).json({ ok: true, motivo: "Esta hoja ya está en Drive" });
    marca = `drive_hoja|${id}`;

    let d = {}; try { d = JSON.parse(hoja.datos || "{}"); } catch {}
    const persona = limpio(d.nombre) || "Sin nombre";
    const { anio, mes } = mesDeLaHoja(d, hoja.created_at);
    const base = `${persona} - ${mes}`;

    const archivos = [];
    // La hoja en PDF: el HTML generado al enviarla, sin el bloque de fotos de tickets
    // (los tickets van aparte como archivos, que en el PDF no se verían)
    if (d.html) {
      const html = String(d.html).replace(/<div class="tickets">[\s\S]*?<\/div><\/div>/, "");
      archivos.push({ nombre: `Hoja de gastos - ${base}.pdf`, html });
    }
    // Tickets y justificantes
    const tickets = Array.isArray(d.tickets) ? d.tickets : [];
    for (let i = 0; i < tickets.length; i++) {
      const t = tickets[i];
      const path = String(t.path || "");
      if (!path.startsWith("hojas/")) continue;
      const f = await fetch(`${SB_URL}/storage/v1/object/${BUCKET}/${path}`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } });
      if (!f.ok) { console.warn("ticket no encontrado", path); continue; }
      const mime = f.headers.get("content-type") || "application/octet-stream";
      archivos.push({ nombre: `Ticket ${i + 1} - ${persona} - ${limpio(t.nombre) || "justificante"}`, mime, data: Buffer.from(await f.arrayBuffer()).toString("base64") });
    }
    if (!archivos.length) throw new Error("La hoja no tiene nada que guardar");

    const r = await fetch(process.env.DRIVE_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      redirect: "follow",
      body: JSON.stringify({
        secret: process.env.DRIVE_SECRET,
        ruta: ["FINANZAS", "Hoja de Gastos", anio, mes, `${base} - ${eur(d.total)}`],
        descripcion: `Hoja de gastos de ${d.nombre || persona} · aprobada en la app KEIA por ${yo.nombre}`,
        archivos,
      }),
    });
    const txt = await r.text();
    let out = {}; try { out = JSON.parse(txt); } catch { out = { error: txt.slice(0, 200) }; }
    if (!r.ok || !out.ok) throw new Error(out.error || `Drive ${r.status}`);
    return res.status(200).json({ ok: true, carpeta: out.carpeta, archivos: archivos.length });
  } catch (e) {
    console.error(e);
    if (marca) await sb(`audit_progress?key=eq.${encodeURIComponent(marca)}`, { method: "DELETE" }).catch(() => {});
    return res.status(500).json({ error: e.message });
  }
}
