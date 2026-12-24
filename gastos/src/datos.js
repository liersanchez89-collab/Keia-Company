// Dónde se guardan los datos. Con Supabase configurado: en tu cuenta. Sin él: en este navegador.
import { createClient } from "@supabase/supabase-js";
import { isoLocal, sumarMeses, diasDe } from "./logica.js";

const URL_SB = import.meta.env.VITE_SUPABASE_URL, CLAVE = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const sb = URL_SB && CLAVE ? createClient(URL_SB, CLAVE) : null;
const VACIO = { movimientos: [], reglas: [], presupuestos: [], cuentas: [] };

const ok = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};

async function todos(tabla, ...orden) {   // Supabase da como mucho 1000 filas por petición
  const filas = [];
  for (let i = 0; ; i += 1000) {
    let q = sb.from(tabla).select("*");
    for (const c of orden) q = q.order(c);
    const p = ok(await q.range(i, i + 999));
    filas.push(...p);
    if (p.length < 1000) return filas;
  }
}

const nube = {
  cargar: async () => {
    const [movimientos, reglas, presupuestos, cuentas] = await Promise.all([
      todos("movimientos", "fecha", "id"), todos("reglas", "patron"), todos("presupuestos", "categoria"), todos("cuentas", "id")]);
    return { movimientos, reglas, presupuestos, cuentas };
  },
  insertar: async (movs) => {
    for (let i = 0; i < movs.length; i += 500)
      ok(await sb.from("movimientos").upsert(movs.slice(i, i + 500), { onConflict: "user_id,cuenta_id,ref", ignoreDuplicates: true }));
  },
  cambiar: async (id, campos) => ok(await sb.from("movimientos").update(campos).eq("id", id)),
  borrar: async (ids) => {
    for (let i = 0; i < ids.length; i += 100) ok(await sb.from("movimientos").delete().in("id", ids.slice(i, i + 100)));
  },
  regla: async (patron, categoria) => ok(categoria
    ? await sb.from("reglas").upsert({ patron, categoria }, { onConflict: "user_id,patron" })
    : await sb.from("reglas").delete().eq("patron", patron)),
  presupuesto: async (categoria, centimos) => ok(centimos
    ? await sb.from("presupuestos").upsert({ categoria, centimos }, { onConflict: "user_id,categoria" })
    : await sb.from("presupuestos").delete().eq("categoria", categoria)),
};

// Almacén en memoria con la misma forma; `guardar` decide si además se escribe en el navegador
function memoria(d, guardar) {
  const poner = (lista, clave, v, fila) => [...lista.filter((x) => x[clave] !== v), ...(fila ? [fila] : [])];
  return {
    cargar: async () => ({ ...d }),
    insertar: async (movs) => {
      const hay = new Set(d.movimientos.map((m) => `${m.cuenta_id}|${m.ref}`));
      d.movimientos = [...d.movimientos, ...movs.filter((m) => !hay.has(`${m.cuenta_id}|${m.ref}`)).map((m) => ({ id: crypto.randomUUID(), nota: "", categoria: null, ...m }))];
      guardar(d);
    },
    cambiar: async (id, c) => { d.movimientos = d.movimientos.map((m) => (m.id === id ? { ...m, ...c } : m)); guardar(d); },
    borrar: async (ids) => { const s = new Set(ids); d.movimientos = d.movimientos.filter((m) => !s.has(m.id)); guardar(d); },
    regla: async (patron, categoria) => { d.reglas = poner(d.reglas, "patron", patron, categoria && { patron, categoria }); guardar(d); },
    presupuesto: async (categoria, centimos) => { d.presupuestos = poner(d.presupuestos, "categoria", categoria, centimos && { categoria, centimos }); guardar(d); },
  };
}

function local() {
  let d = VACIO;
  try { d = { ...VACIO, ...JSON.parse(localStorage.getItem("mis-gastos") || "{}") }; } catch { /* datos ilegibles: se empieza vacío */ }
  return memoria(d, (x) => localStorage.setItem("mis-gastos", JSON.stringify(x)));
}

export function demo() {
  const fijos = [[1, -62000, "Alquiler piso"], [2, 145000, "Nómina"], [4, -999, "Netflix"], [5, -4218, "Iberdrola"], [6, -2990, "Basic Fit"], [7, -1199, "Spotify"], [9, -2500, "Digi Spain"]];
  const sueltos = [["Mercadona", 3240, 4], ["Eroski", 1875, 7], ["Bar Iruña", 640, 3], ["Cafetería Sol", 285, 2], ["Restaurante Kaia", 3150, 11],
    ["Repsol", 4500, 13], ["Barik recarga", 1000, 12], ["Zara", 3995, 17], ["Farmacia Central", 1130, 15], ["Yelmo Cines", 890, 14], ["Amazon", 2349, 9], ["Cajero Kutxabank", 4000, 19]];
  const hoy = isoLocal(), movimientos = [];
  let s = 7;
  const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 5; k >= 0; k--) {
    const mes = sumarMeses(hoy.slice(0, 7), -k);
    const poner = (dia, centimos, comercio) => {
      const fecha = `${mes}-${String(dia).padStart(2, "0")}`;
      if (dia <= diasDe(mes) && fecha <= hoy) movimientos.push({ id: `d${movimientos.length}`, cuenta_id: "demo", ref: `d${movimientos.length}`, fecha, centimos, moneda: "EUR", comercio, concepto: comercio, nota: "", categoria: null });
    };
    fijos.forEach((f) => poner(...f));
    for (const [n, c, cada] of sueltos) for (let d = 1 + Math.floor(azar() * cada); d <= 31; d += cada) poner(d, -Math.round(c * (0.6 + azar() * 0.8)), n);
  }
  return memoria({ ...VACIO, movimientos, presupuestos: [{ categoria: "super", centimos: 35000 }, { categoria: "restaurantes", centimos: 15000 }, { categoria: "compras", centimos: 12000 }],
    cuentas: [{ id: "demo", nombre: "Tarjeta de ejemplo ··1234", saldo: 128450, moneda: "EUR", ultima_sync: new Date().toISOString() }] }, () => {});
}

export const almacen = sb ? nube : local();

export async function banco(accion, datos = {}) {
  const { data } = await sb.auth.getSession();
  const r = await fetch("/api/banco", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token || ""}` },
    body: JSON.stringify({ accion, ...datos }),
  });
  let d = null;
  try { d = await r.json(); } catch { /* `npm run dev` no tiene /api */ }
  if (!r.ok || !d) throw Object.assign(new Error(d?.error || "No se ha podido hablar con el servidor"), { sinConfigurar: r.status === 503 && d?.faltan, faltan: d?.faltan });
  return d;
}
