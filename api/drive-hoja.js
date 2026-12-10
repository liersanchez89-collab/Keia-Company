// Guarda en el Drive del equipo cada hoja de gastos cuando la líder financiera (o un admin) la aprueba.
// Lo llama la app justo después de aprobarla (y el botón 📁 Guardar en Drive):
//   POST /api/drive-hoja?id=<id>  con la sesión de quien aprueba y en el cuerpo
//   { tickets: [{ nombre, tipo:"img", data (JPEG base64), w, h } | { nombre, tipo:"pdf"|"tal_cual", path }] }
// Todo se guarda en PDF y cada cosa por separado, en
// 02Finanzas / 03hoja de gastos / <año> / <mes> / <Persona_Mes> (la persona que creó la hoja desde su cuenta):
//   · Hoja de gastos - <Nombre> - <mes> - <total>.pdf
//   · Ticket 1 - <Nombre> - <nombre del ticket>.pdf, Ticket 2…  (las fotos se pasan a PDF; los PDF van tal cual)
// (solo si una foto no se pudo leer en el navegador, va tal cual se subió).
// Cada hoja se guarda una sola vez (marca drive_hoja|<id> en audit_progress); si un intento se corta,
// pasados 3 minutos se puede reintentar.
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
    const [hoja] = await sb(`solicitudes_hoja_gasto?select=id,estado,datos,created_at,autor&id=eq.${id}`);
    if (!hoja || hoja.estado !== "aprobada") return res.status(409).json({ error: "La hoja no está aprobada" });

    // Una sola vez por hoja. La marca va "en_curso" hasta que Drive confirma; si un intento se quedó
    // colgado (p. ej. se cortó por tiempo), pasados 3 minutos se puede volver a intentar
    marca = `drive_hoja|${id}`;
    const val = { estado: "en_curso", por: yo.nombre, cuando: new Date().toISOString() };
    const m = await sb("audit_progress?on_conflict=key", {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
      body: JSON.stringify({ key: marca, val }),
    });
    if (!m?.length) {
      const [ya] = await sb(`audit_progress?select=val&key=eq.${encodeURIComponent(marca)}`);
      const v = ya?.val || {};
      marca = null; // no es nuestra: no se borra
      if (v.estado !== "en_curso") return res.status(200).json({ ok: true, motivo: "Esta hoja ya está en Drive" });
      if (Date.now() - new Date(v.cuando).getTime() < 3 * 60 * 1000)
        return res.status(200).json({ ok: true, motivo: "Se está guardando ahora mismo en Drive" });
      await sb(`audit_progress?key=eq.${encodeURIComponent(`drive_hoja|${id}`)}`, { method: "PATCH", body: JSON.stringify({ val }) });
      marca = `drive_hoja|${id}`;
    }

    // El Apps Script tiene que estar actualizado (carpetas 02Finanzas / 03hoja de gastos): si no, no se guarda
    // nada (la app lo reintenta sola más tarde)
    const vr = await fetch(process.env.DRIVE_SCRIPT_URL, {
      method: "POST", headers: { "Content-Type": "text/plain" }, redirect: "follow",
      body: JSON.stringify({ secret: process.env.DRIVE_SECRET, accion: "version" }),
    });
    let ver = {}; try { ver = JSON.parse(await vr.text()); } catch {}
    if (!ver.ok || !(ver.version >= 2)) throw new Error("Falta actualizar el Apps Script de Drive (versión 2)");

    let d = {}; try { d = JSON.parse(hoja.datos || "{}"); } catch {}
    // Carpeta de la persona que creó la hoja desde su cuenta de KEIA (las antiguas sin autor: el nombre de la hoja)
    const persona = limpio(hoja.autor || d.nombre) || "Sin nombre";
    const { anio, mes } = mesDeLaHoja(d, hoja.created_at);
    const base = `${persona} - ${mes}`;

    let body = req.body || {};
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
    const tickets = (Array.isArray(body.tickets) ? body.tickets : []).filter(t =>
      t && ((t.tipo === "img" && typeof t.data === "string" && /^[A-Za-z0-9+/=]+$/.test(t.data.slice(0, 200)))
        || ((t.tipo === "pdf" || t.tipo === "tal_cual") && String(t.path || "").startsWith("hojas/"))));

    // La hoja (el HTML generado al enviarla) sin su bloque de miniaturas de tickets → PDF
    let html = String(d.html || "");
    if (!html) throw new Error("La hoja no tiene el documento generado");
    const iT = html.indexOf('<div class="tickets">');
    const iFin = html.lastIndexOf("</div></body>");
    if (iT >= 0 && iFin > iT) html = html.slice(0, iT) + html.slice(iFin);
    const archivos = [{ nombre: `Hoja de gastos - ${base} - ${eur(d.total)}.pdf`, html }];

    // Cada ticket en su propio PDF
    const esc = t => String(t || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const sinExt = n => limpio(String(n || "justificante").replace(/\.[a-z0-9]{2,5}$/i, "")) || "justificante";
    for (let i = 0; i < tickets.length; i++) {
      const t = tickets[i];
      const nombre = `Ticket ${i + 1} - ${persona} - ${sinExt(t.nombre)}`;
      if (t.tipo === "img") {
        const w0 = +t.w || 600, h0 = +t.h || 800, k = Math.min(680 / w0, 940 / h0, 1.5);
        archivos.push({
          nombre: `${nombre}.pdf`,
          html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${esc(nombre)}</title></head>
<body style="margin:0;padding:0;text-align:center">
<img src="data:image/jpeg;base64,${t.data}" width="${Math.round(w0 * k)}" height="${Math.round(h0 * k)}"/>
</body></html>`,
        });
        continue;
      }
      const f = await fetch(`${SB_URL}/storage/v1/object/${BUCKET}/${t.path}`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } });
      if (!f.ok) { console.warn("ticket no encontrado", t.path); continue; }
      const mime = t.tipo === "pdf" ? "application/pdf" : (f.headers.get("content-type") || "application/octet-stream");
      const ext = t.tipo === "pdf" ? ".pdf" : (String(t.path).match(/\.[a-z0-9]{2,5}$/i)?.[0] || "");
      archivos.push({ nombre: `${nombre}${ext}`, mime, data: Buffer.from(await f.arrayBuffer()).toString("base64") });
    }

    const r = await fetch(process.env.DRIVE_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      redirect: "follow",
      body: JSON.stringify({
        secret: process.env.DRIVE_SECRET,
        ruta: ["02Finanzas", "03hoja de gastos", anio, mes, `${persona}_${mes}`],
        exactaDesde: 4, // la carpeta de la persona (Persona_Mes), con su nombre exacto
        descripcion: `Hoja de gastos de ${d.nombre || persona} · aprobada en la app KEIA por ${yo.nombre}`,
        archivos,
      }),
    });
    const txt = await r.text();
    let out = {}; try { out = JSON.parse(txt); } catch { out = { error: txt.slice(0, 200) }; }
    if (!r.ok || !out.ok) throw new Error(out.error || `Drive ${r.status}`);
    await sb(`audit_progress?key=eq.${encodeURIComponent(marca)}`, {
      method: "PATCH", body: JSON.stringify({ val: { ...val, estado: "hecho", url: out.url || "", archivos: archivos.length } }),
    }).catch(() => {});
    return res.status(200).json({ ok: true, carpeta: out.carpeta, url: out.url, archivos: archivos.length });
  } catch (e) {
    console.error(e);
    if (marca) await sb(`audit_progress?key=eq.${encodeURIComponent(marca)}`, { method: "DELETE" }).catch(() => {});
    return res.status(500).json({ error: e.message });
  }
}
