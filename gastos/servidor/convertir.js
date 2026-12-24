// Pasa los movimientos de Enable Banking al formato de la app. Sin red ni base de datos: se prueba en test/.
import { createHash } from "node:crypto";

const IGNORADOS = new Set(["CNCL", "RJCT", "SCHD"]);   // anulados, rechazados y programados
const PENDIENTES = new Set(["PDNG", "HOLD"]);
const limpio = (t) => String(t || "").replace(/\s+/g, " ").trim();

// "12.3" → 1230, sin pasar por decimales de coma flotante
export function aCentimos(txt) {
  const m = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(String(txt).trim());
  if (!m) throw new Error(`Importe no válido: ${txt}`);
  const dec = (m[3] || "").padEnd(3, "0");
  const c = Number(m[2]) * 100 + Number(dec.slice(0, 2)) + (Number(dec[2]) >= 5 ? 1 : 0);
  return m[1] === "-" ? -c : c;
}

export function convertir(transacciones, hoy = new Date().toISOString().slice(0, 10)) {
  const porRef = new Map(), repes = new Map();
  for (const t of transacciones) {
    if (IGNORADOS.has(t.status)) continue;
    const pendiente = PENDIENTES.has(t.status);
    const fecha = t.transaction_date || t.booking_date || t.value_date || hoy;
    const abs = Math.abs(aCentimos(t.transaction_amount.amount));
    const centimos = t.credit_debit_indicator === "DBIT" ? -abs : abs;
    const texto = limpio((t.remittance_information || []).join(" "));
    const otro = limpio(centimos < 0 ? t.creditor?.name : t.debtor?.name);
    const concepto = texto || limpio(t.bank_transaction_code?.description) || otro;

    // entry_reference es único y fijo por cuenta; transaction_id NO lo es (lo dice su documentación).
    // Si el banco no lo da, se usa el contenido más un contador (dos cafés iguales el mismo día son dos gastos).
    const huella = `${fecha}|${centimos}|${otro}|${texto}`;
    let ref;
    if (t.entry_reference && !pendiente) {
      ref = `b:${t.entry_reference}`;
      const ya = porRef.get(ref);
      if (ya && (ya.fecha !== fecha || ya.centimos !== centimos)) ref += `#${fecha}#${centimos}`;
    } else {
      const clave = `${pendiente ? "p" : "h"}|${huella}`;
      const n = repes.get(clave) || 0;
      repes.set(clave, n + 1);
      ref = `${pendiente ? "p" : "h"}:${createHash("sha256").update(`${huella}|${n}`).digest("hex").slice(0, 32)}`;
    }
    porRef.set(ref, {
      ref, fecha, centimos,
      moneda: t.transaction_amount.currency || "EUR",
      comercio: otro || concepto || "Sin nombre",
      concepto, mcc: t.merchant_category_code || null, pendiente,
    });
  }
  return [...porRef.values()];
}

// El saldo más útil de los que dé el banco: disponible si lo hay; si no, el contable
export function elegirSaldo(saldos) {
  for (const tipo of ["ITAV", "CLAV", "ITBD", "CLBD", "XPCD"]) {
    const s = saldos.find((x) => x.balance_type === tipo);
    if (s) return aCentimos(s.balance_amount.amount);
  }
  return saldos[0] ? aCentimos(saldos[0].balance_amount.amount) : null;
}
