// Sincronización automática de cada mañana (vercel.json → crons). Vercel manda CRON_SECRET en la cabecera.
import { timingSafeEqual } from "node:crypto";
import { baseDatos, banco, faltan, ok, sincronizarConexion } from "../servidor/sincronizar.js";

export const config = { maxDuration: 60 };

export default async function handler(req, res) {
  const f = faltan("CRON_SECRET", "VITE_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "ENABLE_BANKING_APP_ID", "ENABLE_BANKING_PRIVATE_KEY");
  if (f.length) return res.status(503).json({ error: "Sin configurar" });
  const dado = Buffer.from(String(req.headers.authorization || ""));
  const bueno = Buffer.from(`Bearer ${process.env.CRON_SECRET}`);
  if (dado.length !== bueno.length || !timingSafeEqual(dado, bueno)) return res.status(401).json({ error: "No autorizado" });
  try {
    const db = baseDatos(), eb = banco();
    const activas = ok(await db.from("conexiones").select("*").eq("estado", "activa"));
    const r = [];
    for (const c of activas) r.push(await sincronizarConexion(db, eb, c));
    return res.status(200).json({ conexiones: r.length, conError: r.filter((x) => x.error).length });
  } catch (e) {
    console.error("diario", e.message);
    return res.status(500).json({ error: "Ha fallado la sincronización" });
  }
}
