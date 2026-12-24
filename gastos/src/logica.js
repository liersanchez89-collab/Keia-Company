// Cálculos de la app: nada de pantalla ni de red (se prueba en test/).
export const CATEGORIAS = [
  { id: "super", nombre: "Supermercado", icono: "🛒", mcc: /^(5411|5422|5441|5451|5462|5499)$/,
    re: /MERCADONA|CARREFOUR|LIDL|ALDI|EROSKI|ALCAMPO|CONSUM|HIPERCOR|SUPERCOR|AHORRAMAS|BM SUPER|SUPERMERC|\bDIA (RETAIL|SA|%)|UVESCO|SUPER AMARA|SIMPLY|GADIS|FRUTERIA|PANADERIA|CARNICERIA|PESCADERIA/ },
  { id: "restaurantes", nombre: "Bares y restaurantes", icono: "🍽️", mcc: /^(5811|5812|5813|5814)$/,
    re: /RESTAURANT|\bBAR\b|\bCAFE|CAFETERIA|TABERNA|PIZZ|BURGER|MCDONALD|\bKFC\b|TELEPIZZA|GLOVO|UBER ?EATS|JUST ?EAT|STARBUCKS|KEBAB|SUSHI|ASADOR|CERVECER|SIDRERIA|HELADER/ },
  { id: "transporte", nombre: "Transporte", icono: "🚌", mcc: /^(4111|4112|4121|4131|4784|5541|5542|5552|7523|7512|7538)$/,
    re: /REPSOL|CEPSA|MOEVE|GALP|SHELL|\bBP\b|PETRONOR|GASOLIN|E\.?S\. |RENFE|METRO|EUSKOTREN|BILBOBUS|BIZKAIBUS|DBUS|LURRALDEBUS|\bALSA\b|CABIFY|\bUBER\b|BOLT|TAXI|PARKING|APARCA|AUTOPISTA|PEAJE|BARIK|\bEMT\b|\bTMB\b/ },
  { id: "casa", nombre: "Casa y recibos", icono: "🏠", mcc: /^(4814|4900|5200|5211|5712|5722|6513)$/,
    re: /ALQUILER|COMUNIDAD DE PROP|IBERDROLA|ENDESA|NATURGY|HOLALUZ|TOTALENERGIES|CONSORCIO DE AGUAS|CANAL DE ISABEL|MOVISTAR|VODAFONE|ORANGE|MASMOVIL|YOIGO|DIGI SPAIN|EUSKALTEL|PEPEPHONE|LOWI|HIPOTECA|SEGURO|MAPFRE|IKEA|LEROY|BRICO/ },
  { id: "suscripciones", nombre: "Suscripciones", icono: "🔁", mcc: /^(4899|5815|5816|5817|5818|5968)$/,
    re: /NETFLIX|SPOTIFY|\bHBO\b|DISNEY ?(PLUS|\+)|PRIME VIDEO|AMAZON PRIME|DAZN|FILMIN|ICLOUD|APPLE\.COM|GOOGLE|YOUTUBE|MICROSOFT|ADOBE|CANVA|OPENAI|ANTHROPIC|CLAUDE\.AI|DROPBOX|NOTION|PATREON|PLAYSTATION|NINTENDO|XBOX/ },
  { id: "compras", nombre: "Compras y ropa", icono: "🛍️", mcc: /^(5300|5310|5311|5331|5399|5611|5621|5631|5641|5651|5661|5691|5699|5732|5734|5941|5942|5944|5977|5999)$/,
    re: /AMAZON|AMZN|ZARA|INDITEX|PULL ?& ?BEAR|BERSHKA|STRADIVARIUS|PRIMARK|\bH ?& ?M\b|ZALANDO|SHEIN|TEMU|ALIEXPRESS|DECATHLON|CORTE INGLES|MEDIA ?MARKT|FNAC|PCCOMPONENTES|WALLAPOP|VINTED|UNIQLO|\bNIKE\b|SPRINTER|TIGER|LIBRERIA/ },
  { id: "salud", nombre: "Salud y deporte", icono: "💊", mcc: /^(5912|5976|7230|7298|7997|8011|8021|8042|8043|8050|8062|8071|8099)$/,
    re: /FARMACIA|DENTAL|DENTISTA|CLINICA|HOSPITAL|OPTICA|FISIO|PSICOLOG|SANITAS|ADESLAS|\bGYM\b|GIMNASIO|BASIC ?FIT|MCFIT|POLIDEPORTIVO|PELUQUER|BARBER/ },
  { id: "ocio", nombre: "Ocio", icono: "🎟️", mcc: /^(7832|7841|7911|7922|7929|7932|7933|7941|7991|7994|7996|7998|7999)$/,
    re: /\bCINE|YELMO|CINESA|TEATRO|CONCIERTO|TICKETMASTER|ENTRADAS|FEVER|DISCOTECA|STEAM|MUSEO|KUTXABANK KIROL/ },
  { id: "viajes", nombre: "Viajes", icono: "✈️", mcc: /^(3[0-9]{3}|4411|4511|4722|7011|7033)$/,
    re: /BOOKING|AIRBNB|RYANAIR|VUELING|IBERIA\b|EASYJET|VOLOTEA|LUFTHANSA|HOTEL|HOSTAL|HOSTEL|EDREAMS|SKYSCANNER|\bAENA\b/ },
  { id: "educacion", nombre: "Educación", icono: "🎓", mcc: /^(8211|8220|8241|8244|8249|8299)$/,
    re: /UNIVERSI|MONDRAGON|MATRICULA|ACADEMIA|UDEMY|COURSERA|DUOLINGO|COLEGIO/ },
  { id: "efectivo", nombre: "Efectivo", icono: "💶", mcc: /^(6010|6011)$/, re: /CAJERO|REINTEGRO|RETIRADA (DE )?EFECTIVO|\bATM\b/ },
  { id: "comisiones", nombre: "Comisiones e impuestos", icono: "🏦", mcc: /^(9211|9222|9311|9399)$/,
    re: /COMISION|INTERESES|IMPUESTO|HACIENDA|AEAT|DIPUTACION FORAL|AYUNTAMIENTO|\bTASA\b/ },
  { id: "otros", nombre: "Otros", icono: "📦" },
  { id: "ingresos", nombre: "Ingresos", icono: "💰" },
  { id: "traspasos", nombre: "Traspasos (no cuentan)", icono: "↔️" },
];
export const CAT = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c]));
export const DE_GASTO = CATEGORIAS.filter((c) => c.id !== "ingresos" && c.id !== "traspasos");

// Dinero entre cuentas propias. El recibo mensual de la tarjeta va aquí para no contar dos veces sus compras.
const TRASPASO = /TRASPASO|(LIQUIDACION|RECIBO|PAGO|CARGO) (DE |DE LA |MENSUAL )?TARJETAS?( DE)? CREDITO|LIQUIDACION (DE )?(LA |LAS )?TARJETA|TOP-? ?UP|RECARGA (DE )?(CUENTA|REVOLUT)/;
const DEVOLUCION = /DEVOLUCION|REEMBOLSO|REFUND|ANULACION|ABONO (DE )?COMPRA/;

export const mayus = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();

// El comercio sin lo que cambia de una compra a otra (nº de tarjeta, fecha…): "COMPRA TARJ. 5402XX12 MERCADONA 3421" → "MERCADONA"
export function claveComercio(m) {
  const t = mayus(m.comercio || m.concepto);
  const c = t
    .replace(/\b(COMPRA|PAGO|OPERACION)S?( INTERNET)?( (CON|EN|DE))?( (LA )?TARJ(ETA)?\b\.?)?( (EN|A)\b)?/g, " ")
    .replace(/\bTARJ(ETA)?\b\.?:?/g, " ")
    .replace(/\S*[\dX*]{4,}\S*/g, (p) => (/\d|\*/.test(p) ? " " : p))
    .replace(/\b\d+([/.\-:]\d+)*\b/g, " ")
    .replace(/[^A-Z&+ ]/g, " ").replace(/\s+/g, " ").trim();
  return c || t.trim();
}

// Para enseñarlo: si el banco mete el nº de tarjeta en el nombre, se quita
export const nombreDe = (m) => (/\bTARJ|\d{4}[X*\d]{4}/i.test(m.comercio) ? claveComercio(m).toLowerCase().replace(/(^| )\S/g, (x) => x.toUpperCase()) : m.comercio);

export function categoriaDe(m, reglas) {
  if (m.categoria && CAT[m.categoria]) return m.categoria;
  const regla = reglas?.get(claveComercio(m));
  if (regla && CAT[regla]) return regla;
  const t = mayus(`${m.comercio} ${m.concepto}`);
  if (TRASPASO.test(t)) return "traspasos";
  if (m.centimos > 0 && !DEVOLUCION.test(t)) return "ingresos";
  return (m.mcc && DE_GASTO.find((c) => c.mcc?.test(m.mcc))?.id) || DE_GASTO.find((c) => c.re?.test(t))?.id || "otros";
}

// ── Fechas: siempre "AAAA-MM-DD" y "AAAA-MM", en hora local ──
const dd = (n) => String(n).padStart(2, "0");
export const isoLocal = (d = new Date()) => `${d.getFullYear()}-${dd(d.getMonth() + 1)}-${dd(d.getDate())}`;
export function sumarMeses(mes, n) {
  const [a, m] = mes.split("-").map(Number);
  const t = a * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${dd((t % 12) + 1)}`;
}
export const diasDe = (mes) => { const [a, m] = mes.split("-").map(Number); return new Date(a, m, 0).getDate(); };
export const nombreMes = (mes, largo = true) => {
  const [a, m] = mes.split("-").map(Number);
  const t = new Date(a, m - 1, 1).toLocaleDateString("es-ES", largo ? { month: "long", year: "numeric" } : { month: "short" });
  return t.replace(".", "").replace(/^./, (x) => x.toUpperCase());
};
export const euros = (c, decimales = 2) =>
  (Math.round(c) / 100).toLocaleString("es-ES", { style: "currency", currency: "EUR", minimumFractionDigits: decimales, maximumFractionDigits: decimales, useGrouping: "always" });

// ── Resúmenes. `movs` ya lleva `cat` (categoriaDe). Solo suma euros. ──
const cuenta = (m) => m.moneda === "EUR" && m.cat !== "traspasos";
const esGasto = (m) => cuenta(m) && m.cat !== "ingresos";

export function resumenMes(movs, mes, hastaDia = 31) {
  const porCategoria = {};
  let gastado = 0, ingresado = 0;
  for (const m of movs) {
    if (!m.fecha.startsWith(mes) || Number(m.fecha.slice(8)) > hastaDia || !cuenta(m)) continue;
    if (m.cat === "ingresos") { ingresado += m.centimos; continue; }
    gastado -= m.centimos;                                   // una devolución (+) resta de lo gastado
    porCategoria[m.cat] = (porCategoria[m.cat] || 0) - m.centimos;
  }
  return { gastado, ingresado, porCategoria };
}
export function acumulado(movs, mes) {
  const dias = Array(diasDe(mes)).fill(0);
  for (const m of movs) if (m.fecha.startsWith(mes) && esGasto(m)) dias[Number(m.fecha.slice(8)) - 1] -= m.centimos;
  let s = 0;
  return dias.map((x) => (s += x));
}

// ── Importar extractos (CSV del banco, o filas pegadas desde Excel) ──
export function leerImporte(txt) {
  let t = String(txt ?? "").replace(/[\s\u00a0€]|EUR/gi, "").replace(/\u2212/g, "-");
  if (!t) return null;
  const negativo = /^-|-$|^\(.*\)$/.test(t);
  t = t.replace(/[-+()]/g, "");
  if (!/^\d[\d.,']*$/.test(t)) return null;
  const coma = t.lastIndexOf(","), punto = t.lastIndexOf(".");
  let dec = Math.max(coma, punto);
  // Un solo tipo de separador, repetido o seguido de 3 cifras, son miles: "1.234"
  if (dec >= 0 && (coma < 0 || punto < 0) && (t.indexOf(t[dec]) !== dec || t.length - dec - 1 === 3)) dec = -1;
  const entero = (dec < 0 ? t : t.slice(0, dec)).replace(/\D/g, "") || "0";
  const cents = dec < 0 ? "00" : t.slice(dec + 1).replace(/\D/g, "").padEnd(2, "0").slice(0, 2);
  const c = Number(entero) * 100 + Number(cents);
  return negativo ? -c : c;
}
export function leerFecha(txt) {
  const t = String(txt ?? "").trim();
  let a, m, d, r;
  if ((r = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(t))) [, a, m, d] = r.map(Number);
  else if ((r = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/.exec(t))) { [, d, m, a] = r.map(Number); if (a < 100) a += 2000; }
  else return null;
  const f = new Date(a, m - 1, d);
  return f.getMonth() === m - 1 && f.getDate() === d ? isoLocal(f) : null;
}
function partir(texto, sep) {
  const filas = []; let fila = [], campo = "", dentro = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (dentro) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') dentro = false;
      else campo += c;
    } else if (c === '"' && campo === "") dentro = true;
    else if (c === sep) { fila.push(campo); campo = ""; }
    else if (c === "\n") { fila.push(campo); filas.push(fila); fila = []; campo = ""; }
    else if (c !== "\r") campo += c;
  }
  fila.push(campo); filas.push(fila);
  return filas.map((f) => f.map((x) => x.trim())).filter((f) => f.some(Boolean));
}
const BUSCAR = {
  fecha: [/^(F\.?|FECHA)( DE)? ?(OPERACION|OPER|MOVIMIENTO)/, /^FECHA$/, /^FECHA CONTABLE/, /FECHA|DATE|^F\./],
  concepto: [/^COMERCIO/, /^(CONCEPTO|DESCRIPCION|MOVIMIENTO)/, /CONCEPTO|DESCRIP|MOVIMIENTO|DETALLE|OBSERVAC/],
  importe: [/^IMPORTE( \(?(EUR|€)\)?)?$/, /^(IMPORTE|CANTIDAD|AMOUNT)/, /IMPORTE/],
  cargo: [/^(CARGOS?|DEBE|GASTOS?|PAGOS?)$/, /^(CARGO|DEBE)/],
  abono: [/^(ABONOS?|HABER|INGRESOS?)$/, /^(ABONO|HABER)/],
  categoria: [/^CATEGORIA MIS GASTOS$/],
};
// Texto → { cabecera, filas, cols }. Encuentra solo el separador, la fila de títulos y las columnas.
export function leerTabla(texto) {
  const limpio = texto.replace(/^\ufeff/, "");
  let mejor = null;
  for (const sep of ["\t", ";", ","]) {
    const filas = partir(limpio, sep);
    for (let i = 0; i < Math.min(filas.length, 30); i++) {
      const titulos = filas[i].map(mayus), cols = {}, usadas = new Set();
      for (const [k, res] of Object.entries(BUSCAR)) {
        cols[k] = -1;
        for (const re of res) { const j = titulos.findIndex((t, i) => !usadas.has(i) && re.test(t)); if (j >= 0) { cols[k] = j; usadas.add(j); break; } }
      }
      if (cols.importe >= 0) cols.cargo = cols.abono = -1;
      const puntos = (cols.fecha >= 0) + (cols.concepto >= 0) + (cols.importe >= 0 || cols.cargo >= 0);
      if (puntos >= 2 && puntos > (mejor?.puntos || 0)) mejor = { puntos, cabecera: filas[i], filas: filas.slice(i + 1), cols };
    }
  }
  if (mejor) return mejor;
  // Sin títulos (p. ej. filas sueltas copiadas de Excel): se adivina por el contenido
  for (const sep of ["\t", ";", ","]) {
    const filas = partir(limpio, sep), f = filas.find((x) => x.length >= 3 && x.some(leerFecha));
    if (!f) continue;
    const fecha = f.findIndex((x) => leerFecha(x));
    const importe = f.findIndex((x) => !leerFecha(x) && leerImporte(x) !== null);
    const concepto = f.findIndex((x, i) => i !== fecha && i !== importe && /[a-z]{3}/i.test(x) && !leerFecha(x));
    return { cabecera: f.map((_, i) => `Columna ${i + 1}`), filas, cols: { fecha, concepto, importe, cargo: -1, abono: -1, categoria: -1 } };
  }
  return null;
}
function huella(t) {   // hash corto (FNV-1a, dos semillas) solo para reconocer filas repetidas
  let a = 0x811c9dc5, b = 0x1b873593;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x85ebca6b); }
  return (a >>> 0).toString(16).padStart(8, "0") + (b >>> 0).toString(16).padStart(8, "0");
}
export function filasAMovimientos({ filas, cols }, invertir = false) {
  const movs = [], repes = new Map(); let saltadas = 0;
  for (const f of filas) {
    const fecha = leerFecha(f[cols.fecha]);
    let c = cols.importe >= 0 ? leerImporte(f[cols.importe]) : null;
    if (cols.importe < 0) {
      const cargo = leerImporte(f[cols.cargo]), abono = leerImporte(f[cols.abono]);
      if (cargo || abono) c = Math.abs(abono || 0) - Math.abs(cargo || 0);
    }
    if (!fecha || !c) { saltadas++; continue; }
    if (invertir) c = -c;
    const concepto = String(f[cols.concepto] || "Sin concepto").replace(/\s+/g, " ").trim();
    const clave = `${fecha}|${c}|${concepto}`, n = repes.get(clave) || 0;
    repes.set(clave, n + 1);
    const cat = CATEGORIAS.find((x) => x.nombre === f[cols.categoria])?.id || null;
    movs.push({ cuenta_id: "importado", ref: `i:${huella(`${clave}|${n}`)}`, fecha, centimos: c, moneda: "EUR", comercio: concepto, concepto, categoria: cat });
  }
  return { movs, saltadas };
}
// Cuáles de `nuevos` ya están en `banco` (mismo importe, hasta 2 días de diferencia; cada uno se empareja una sola vez)
export function repetidos(nuevos, banco) {
  const libres = new Map();
  for (const m of banco) { const l = libres.get(m.centimos) || []; l.push(Date.parse(m.fecha)); libres.set(m.centimos, l); }
  return nuevos.filter((n) => {
    const l = libres.get(n.centimos) || [], t = Date.parse(n.fecha);
    let i = -1;
    l.forEach((x, j) => { if (Math.abs(x - t) <= 2 * 864e5 && (i < 0 || Math.abs(x - t) < Math.abs(l[i] - t))) i = j; });
    if (i < 0) return false;
    l.splice(i, 1);
    return true;
  });
}
export function aCSV(movs) {
  // Las celdas que empiezan por = + - @ se ejecutarían como fórmula al abrirlas en Excel
  const q = (t) => `"${String(t ?? "").replace(/^([=+\-@\t])/, "'$1").replace(/"/g, '""')}"`;
  return "\ufeff" + ["Fecha;Concepto;Importe;Categoría mis gastos;Nota",
    ...movs.map((m) => [m.fecha, q(m.comercio), (m.centimos / 100).toFixed(2).replace(".", ","), q(CAT[m.cat]?.nombre), q(m.nota)].join(";"))].join("\r\n");
}
