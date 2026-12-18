// Pasa las facturas emitidas/recibidas de la app al Excel de facturas del Drive compartido.
// La app lo llama al aprobar o cambiar una factura: POST /api/drive-excel con
// { facturas: [{ id, tipo: "ingresos"|"gastos", fecha, ref, num_factura, descripcion, proyecto, base, iva, total, pagado, pdf, signo,
//                 num_registro, tipo_operacion, categoria, estado, fecha_pago }],
//   borrar: [{ id, tipo }] } y la sesión de quien la cambia. El Apps Script (DRIVE_SCRIPT_URL) escribe una fila por factura:
// las recibidas en "REGISTRO DE FACTURAS RECIBIDAS <año>" y las emitidas en "REGISTRO DE FACTURAS EMITIDAS <año>",
// en la hoja del mes de la factura.
export const config = { maxDuration: 60 }; // pasar muchas facturas de golpe tarda

const SB_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const txt = (v, n = 300) => String(v ?? "").slice(0, n);

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") return res.status(405).json({ error: "Solo POST" });
    if (!SB_URL || !SB_KEY) return res.status(500).json({ error: "Faltan variables de Supabase" });
    if (!process.env.DRIVE_SCRIPT_URL || !process.env.DRIVE_SECRET)
      return res.status(200).json({ ok: false, motivo: "Drive todavía no está configurado" });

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
    const tipos = ["ingresos", "gastos"];
    const facturas = (Array.isArray(body?.facturas) ? body.facturas : []).slice(0, 500)
      .filter(f => f && f.id != null && tipos.includes(f.tipo))
      .map(f => ({
        id: txt(f.id, 40), tipo: f.tipo, fecha: txt(f.fecha, 12), ref: txt(f.ref, 80), num_factura: txt(f.num_factura, 80),
        descripcion: txt(f.descripcion), proyecto: txt(f.proyecto, 80), base: txt(f.base, 20), iva: txt(f.iva, 6),
        total: txt(f.total, 20), pagado: !!f.pagado, signo: f.signo === "-" ? "-" : "+",
        pdf: /^https:\/\//.test(String(f.pdf || "")) ? txt(f.pdf, 500) : "", persona: yo.nombre,
        num_registro: txt(f.num_registro, 40), tipo_operacion: txt(f.tipo_operacion, 60), categoria: txt(f.categoria, 60), estado: txt(f.estado, 20), fecha_pago: txt(f.fecha_pago, 12),
      }));
    const borrar = (Array.isArray(body?.borrar) ? body.borrar : []).slice(0, 200)
      .filter(b => b && b.id != null && tipos.includes(b.tipo)).map(b => ({ id: txt(b.id, 40), tipo: b.tipo }));
    if (!facturas.length && !borrar.length) return res.status(200).json({ ok: true, hechas: [] });

    const r = await fetch(process.env.DRIVE_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      redirect: "follow",
      body: JSON.stringify({ secret: process.env.DRIVE_SECRET, accion: "factura_excel", facturas, borrar }),
    });
    const t = await r.text();
    let out = {}; try { out = JSON.parse(t); } catch { out = { error: /<html/i.test(t) ? "El script de Drive no responde (¿versión nueva publicada?)" : t.slice(0, 200) }; }
    if (!r.ok || !out.ok) return res.status(502).json({ ok: false, error: out.error || `Drive ${r.status}`, saltadas: out.saltadas });
    return res.status(200).json({ ok: true, hechas: out.hechas, saltadas: out.saltadas, url: out.url });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: e.message });
  }
}
