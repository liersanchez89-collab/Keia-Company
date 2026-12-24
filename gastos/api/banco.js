// Todo lo del banco. POST /api/banco { accion, ... } con la sesión de Supabase en Authorization.
//   estado · bancos · conectar {banco} · finalizar {code,state} · sincronizar · desconectar {id}
import { randomUUID } from "node:crypto";
import { baseDatos, banco, faltan, ok, sincronizarConexion } from "../servidor/sincronizar.js";
import { cabecerasPersona, ErrorBanco } from "../servidor/enablebanking.js";

export const config = { maxDuration: 60 };
const PAIS = "ES";
const MEDIA_HORA = 30 * 60e3;

const verConexion = ({ id, banco, estado, valido_hasta, error }) => ({ id, banco, estado, valido_hasta, error });

async function conectar({ db, eb, yo, body, res }) {
  const elegido = (await eb.bancos(PAIS)).find((b) => b.name === body.banco);
  if (!elegido) return res.status(400).json({ error: "Ese banco no está disponible" });
  const segundos = Math.min(elegido.maximum_consent_validity || 90 * 86400, 180 * 86400);
  const hasta = new Date(Date.now() + segundos * 1000 - 60e3);
  const state = randomUUID();
  // Intentos anteriores que se quedaron a medias
  ok(await db.from("conexiones").delete().eq("user_id", yo).eq("estado", "pendiente")
    .lt("creado", new Date(Date.now() - MEDIA_HORA).toISOString()));
  const { url } = await eb.autorizar({ banco: elegido.name, pais: PAIS, state, redirect: process.env.APP_URL, hasta });
  ok(await db.from("conexiones").insert({ user_id: yo, banco: elegido.name, pais: PAIS, state, valido_hasta: hasta.toISOString() }));
  return res.status(200).json({ url });
}

async function finalizar({ db, eb, yo, body, req, res }) {
  // El state tiene que ser de un intento reciente de ESTA persona; se gasta al usarlo
  const [c] = ok(await db.from("conexiones").update({ state: null }).eq("user_id", yo).eq("estado", "pendiente")
    .eq("state", String(body.state || "")).gt("creado", new Date(Date.now() - MEDIA_HORA).toISOString()).select());
  if (!c) return res.status(400).json({ error: "Este enlace del banco ya no vale. Vuelve a conectar." });
  let sesion;
  try {
    sesion = await eb.crearSesion(String(body.code || ""));
  } catch (e) {
    await db.from("conexiones").delete().eq("id", c.id);
    throw e;
  }
  const cuentas = (sesion.accounts || []).filter((a) => a.uid);
  ok(await db.from("conexiones").update({
    session_id: sesion.session_id, estado: "activa", valido_hasta: sesion.access?.valid_until || c.valido_hasta,
  }).eq("id", c.id));
  if (!cuentas.length) {
    await eb.borrarSesion(sesion.session_id).catch(() => {});
    ok(await db.from("conexiones").delete().eq("id", c.id));
    return res.status(200).json({ error: "El banco no ha dado ninguna cuenta. Enlázala antes en el panel de Enable Banking y marca todas las casillas al autorizar." });
  }
  // La misma cuenta conserva su id entre permisos: al renovar, sigue donde estaba
  ok(await db.from("cuentas").upsert(cuentas.map((a) => {
    const num = a.account_id?.iban || a.account_id?.other?.identification || "";
    return {
      user_id: yo, id: a.identification_hash, conexion_id: c.id, uid: a.uid, tipo: a.cash_account_type, moneda: a.currency,
      nombre: `${a.details || a.product || (a.cash_account_type === "CARD" ? "Tarjeta" : "Cuenta")}${num ? ` ··${num.slice(-4)}` : ""}`,
    };
  }), { onConflict: "user_id,id" }));
  // Permisos viejos del mismo banco que ya no tienen cuentas
  const enUso = new Set(ok(await db.from("cuentas").select("conexion_id").eq("user_id", yo)).map((x) => x.conexion_id));
  for (const v of ok(await db.from("conexiones").select("id,session_id").eq("user_id", yo).eq("banco", c.banco).neq("estado", "pendiente"))) {
    if (enUso.has(v.id)) continue;
    if (v.session_id) await eb.borrarSesion(v.session_id).catch(() => {});
    ok(await db.from("conexiones").delete().eq("id", v.id));
  }
  return res.status(200).json(await sincronizarConexion(db, eb, c, cabecerasPersona(req)));
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Solo POST" });
  const f = faltan("VITE_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "EMAIL_PERMITIDO", "ENABLE_BANKING_APP_ID", "ENABLE_BANKING_PRIVATE_KEY", "APP_URL");
  if (f.length) return res.status(503).json({ error: "El banco aún no está configurado", faltan: f });
  try {
    const db = baseDatos();
    const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    const { data } = token ? await db.auth.getUser(token) : {};
    if (!data?.user) return res.status(401).json({ error: "Vuelve a entrar en la app" });
    if (String(data.user.email).toLowerCase() !== process.env.EMAIL_PERMITIDO.trim().toLowerCase())
      return res.status(403).json({ error: "Este usuario no puede usar el banco" });

    const yo = data.user.id, eb = banco();
    let body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
    body ||= {};

    if (body.accion === "estado") {
      const cs = ok(await db.from("conexiones").select("*").eq("user_id", yo).neq("estado", "pendiente").order("creado"));
      return res.status(200).json({ conexiones: cs.map(verConexion) });
    }
    if (body.accion === "bancos") {
      const lista = (await eb.bancos(PAIS)).filter((b) => (b.psu_types || ["personal"]).includes("personal"));
      return res.status(200).json({ bancos: lista.map((b) => b.name).sort((a, b) => a.localeCompare(b, "es")) });
    }
    if (body.accion === "conectar") return await conectar({ db, eb, yo, body, res });
    if (body.accion === "finalizar") return await finalizar({ db, eb, yo, body, req, res });
    if (body.accion === "sincronizar") {
      const r = [];
      for (const c of ok(await db.from("conexiones").select("*").eq("user_id", yo).eq("estado", "activa")))
        r.push(await sincronizarConexion(db, eb, c, cabecerasPersona(req)));
      return res.status(200).json({ leidos: r.reduce((s, x) => s + x.leidos, 0), error: r.find((x) => x.error)?.error || null });
    }
    if (body.accion === "desconectar") {
      const [c] = ok(await db.from("conexiones").select("*").eq("user_id", yo).eq("id", String(body.id)));
      if (!c) return res.status(404).json({ error: "Esa conexión ya no existe" });
      if (c.session_id) {
        try { await eb.borrarSesion(c.session_id); }
        catch (e) { if (!e.caducado && e.status !== 404) throw e; }   // si ya no existía, mejor
      }
      ok(await db.from("conexiones").delete().eq("id", c.id));
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ error: "Acción no válida" });
  } catch (e) {
    console.error("banco", e.codigo || "", e.status || "", e.message);
    const inactiva = e instanceof ErrorBanco && e.status === 403;
    return res.status(502).json({
      error: inactiva ? "Enable Banking no da acceso: comprueba que la aplicación está activada y con tu cuenta enlazada."
        : e instanceof ErrorBanco ? `El banco ha fallado: ${e.message}` : "Algo ha fallado en el servidor. Inténtalo otra vez.",
    });
  }
}
