// Google Calendar de cada persona dentro de la app (pestaña Calendario): cada uno ve SOLO el suyo,
// el del correo con el que ha entrado (nunca se puede pedir el de otro).
// Usa el mismo Google Apps Script que la copia de facturas en Drive (DRIVE_SCRIPT_URL y DRIVE_SECRET en Vercel),
// que corre con esa cuenta y tiene permiso de Calendar.
// POST /api/google-calendar con la sesión de quien lo pide:
//   { accion: "eventos", desde: ISO, hasta: ISO }          → { ok, eventos: [...] }
//   { accion: "crear", titulo, fecha: "AAAA-MM-DD", descripcion } → crea un evento de día completo
// Solo miembros del equipo (admin o miembro); los visitantes no lo ven.
const SB_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") return res.status(405).json({ error: "Solo POST" });
    if (!SB_URL || !SB_KEY) return res.status(500).json({ error: "Faltan variables de Supabase" });
    if (!process.env.DRIVE_SCRIPT_URL || !process.env.DRIVE_SECRET)
      return res.status(200).json({ ok: false, motivo: "Google todavía no está configurado" });

    const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    const u = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${token}` } });
    if (!u.ok) return res.status(401).json({ error: "Sesión no válida" });
    const email = String((await u.json()).email || "").toLowerCase();
    const p = await fetch(`${SB_URL}/rest/v1/perfiles?select=nombre,rol&email=eq.${encodeURIComponent(email)}`,
      { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } });
    const [yo] = p.ok ? await p.json() : [];
    if (!yo || !["admin", "miembro"].includes(yo.rol)) return res.status(403).json({ error: "Solo miembros del equipo" });

    let body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
    const accion = String(body?.accion || "");

    let datos;
    if (accion === "eventos") {
      const desde = new Date(body.desde), hasta = new Date(body.hasta);
      if (isNaN(desde) || isNaN(hasta) || hasta <= desde || hasta - desde > 400 * 864e5)
        return res.status(400).json({ error: "Fechas no válidas" });
      datos = { accion: "calendario_eventos", cal: email, desde: desde.toISOString(), hasta: hasta.toISOString() };
    } else if (accion === "crear") {
      const titulo = String(body.titulo || "").trim().slice(0, 300);
      const fecha = String(body.fecha || "");
      if (!titulo || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return res.status(400).json({ error: "Falta título o fecha" });
      const desc = String(body.descripcion || "").slice(0, 1800);
      datos = { accion: "calendario_crear", cal: email, titulo, fecha, descripcion: `${desc}${desc ? "\n\n" : ""}Añadido desde la app KEIA por ${yo.nombre}` };
    } else return res.status(400).json({ error: "Acción no válida" });

    const r = await fetch(process.env.DRIVE_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      redirect: "follow",
      // archivos: [] → si el script aún es la versión antigua (solo Drive), no crea ningún archivo
      body: JSON.stringify({ secret: process.env.DRIVE_SECRET, archivos: [], ...datos }),
    });
    const txt = await r.text();
    let out = {}; try { out = JSON.parse(txt); } catch { out = { error: txt.slice(0, 200) }; }
    if (out.error === "SIN_ACCESO")
      return res.status(200).json({ ok: false, sinAcceso: true, email, motivo: "Tu calendario todavía no está compartido con la app" });
    if (!r.ok || !out.ok) return res.status(502).json({ ok: false, error: out.error || `Google ${r.status}` });
    // Script antiguo (sin Calendar): contesta ok pero sin eventos ni id
    if (!("eventos" in out) && !("id" in out))
      return res.status(200).json({ ok: false, motivo: "Falta actualizar el Apps Script con la parte de Calendar" });
    if (accion === "eventos") return res.status(200).json({ ok: true, eventos: Array.isArray(out.eventos) ? out.eventos : [] });
    return res.status(200).json({ ok: true, id: out.id });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: e.message });
  }
}
