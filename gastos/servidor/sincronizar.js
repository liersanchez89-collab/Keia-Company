import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { crearCliente, ErrorBanco } from "./enablebanking.js";
import { convertir, elegirSaldo } from "./convertir.js";

const DIA = 864e5;
const dia = (ms) => new Date(ms).toISOString().slice(0, 10);

export function faltan(...nombres) {
  return nombres.filter((n) => !process.env[n]);
}
export const baseDatos = () =>
  createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
export const banco = () =>
  crearCliente({ appId: process.env.ENABLE_BANKING_APP_ID, pem: process.env.ENABLE_BANKING_PRIVATE_KEY });

export function ok({ data, error }) {
  if (error) throw new Error(`Base de datos: ${error.message}`);
  return data;
}

async function traer(eb, cuenta, persona) {
  if (cuenta.ultima_sync) {
    // Diez días de margen: los bancos apuntan compras con retraso y las repetidas no se duplican
    return eb.movimientos(cuenta.uid, { desde: dia(new Date(cuenta.ultima_sync).getTime() - 10 * DIA), persona });
  }
  // La primera vez, todo el histórico que deje el banco; si no lo admite, 89 días (lo garantizado)
  try {
    return await eb.movimientos(cuenta.uid, { estrategia: "longest", persona });
  } catch (e) {
    if (!(e instanceof ErrorBanco) || e.caducado || e.limite || e.codigo?.startsWith("PSU_HEADER")) throw e;
    return eb.movimientos(cuenta.uid, { desde: dia(Date.now() - 89 * DIA), persona });
  }
}

async function sincronizarCuenta(db, eb, cuenta, persona) {
  const empezado = new Date().toISOString(), sync_id = randomUUID();
  let filas;
  try {
    filas = await traer(eb, cuenta, persona);
  } catch (e) {
    // Hay bancos que rechazan estas cabeceras si no están todas las que piden: se prueba sin ellas
    if (!persona || !e.codigo?.startsWith("PSU_HEADER")) throw e;
    persona = undefined;
    filas = await traer(eb, cuenta, persona);
  }

  const movs = convertir(filas).map((m) => ({ ...m, user_id: cuenta.user_id, cuenta_id: cuenta.id, sync_id }));
  // Solo se mandan los campos del banco: tu categoría y tus notas no se tocan
  for (let i = 0; i < movs.length; i += 500)
    ok(await db.from("movimientos").upsert(movs.slice(i, i + 500), { onConflict: "user_id,cuenta_id,ref" }));
  // Los pendientes de antes que ya no salen es que se han cobrado (ya están como definitivos) o anulado
  ok(await db.from("movimientos").delete().eq("user_id", cuenta.user_id).eq("cuenta_id", cuenta.id)
    .eq("pendiente", true).or(`sync_id.is.null,sync_id.neq.${sync_id}`));

  const cambios = { ultima_sync: empezado };
  try { cambios.saldo = elegirSaldo(await eb.saldos(cuenta.uid, persona)); }
  catch (e) { if (e.caducado) throw e; /* sin saldo no pasa nada: los movimientos ya están */ }
  ok(await db.from("cuentas").update(cambios).eq("user_id", cuenta.user_id).eq("id", cuenta.id));
  return movs.length;
}

function explicar(e) {
  if (!(e instanceof ErrorBanco)) return e.message;
  if (e.caducado) return "El permiso del banco ha caducado. Vuelve a conectarlo.";
  if (e.limite) return "El banco no deja leer más veces por hoy. Mañana se actualiza solo.";
  return `El banco ha fallado: ${e.message}`;
}

// Sincroniza todas las cuentas de una conexión. No lanza errores: los deja apuntados en la conexión.
export async function sincronizarConexion(db, eb, conexion, persona) {
  const cuentas = ok(await db.from("cuentas").select("*").eq("conexion_id", conexion.id).not("uid", "is", null));
  let leidos = 0, error = null, estado = "activa";
  for (const c of cuentas) {
    try { leidos += await sincronizarCuenta(db, eb, c, persona); }
    catch (e) {
      console.error("sincronizar", e.codigo || "", e.status || "", e instanceof ErrorBanco ? "" : e.message);
      error = explicar(e);
      if (e.caducado) { estado = "caducada"; break; }
    }
  }
  ok(await db.from("conexiones").update({ error, estado }).eq("id", conexion.id));
  return { leidos, error };
}
