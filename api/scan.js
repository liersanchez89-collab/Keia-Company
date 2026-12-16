// Lee una factura (PDF o foto) con Claude y devuelve sus datos en JSON.
// La app manda { mediaType, b64, isPdf, tipo } (tipo: "ingresos" = emitida por KEIA, "gastos" = recibida).
// Devuelve { datos: { num_factura, fecha, contraparte, nif, concepto, base, iva, cuota_iva, total } } ya limpios
// (números con punto decimal, fecha DD/MM/AAAA, IVA como "21%") y, por compatibilidad, la respuesta original.
const num = x => {
  const s = String(x ?? "").trim().replace(/\s|€|EUR/gi, "");
  if (!s) return null;
  const t = s.includes(",") && s.includes(".")
    ? (s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, ""))
    : s.replace(",", ".");
  const n = parseFloat(t);
  return isNaN(n) ? null : n;
};
const fecha = f => {
  const s = String(f || "").trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return `${m[3].padStart(2, "0")}/${m[2].padStart(2, "0")}/${m[1]}`;
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if (m) return `${m[1].padStart(2, "0")}/${m[2].padStart(2, "0")}/${m[3].length === 2 ? "20" + m[3] : m[3]}`;
  return "";
};

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const { mediaType, b64, isPdf, tipo } = req.body || {};
  if (!b64 || !mediaType) return res.status(400).json({ error: "Missing b64 or mediaType" });

  const quien = tipo === "ingresos"
    ? "Es una factura EMITIDA por KEIA: la contraparte es el CLIENTE (a quien va dirigida), no KEIA."
    : "Es una factura RECIBIDA por KEIA: la contraparte es el PROVEEDOR (quien la emite), no KEIA.";

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 800,
        messages: [{
          role: "user",
          content: [
            isPdf
              ? { type: "document", source: { type: "base64", media_type: mediaType, data: b64 } }
              : { type: "image", source: { type: "base64", media_type: mediaType, data: b64 } },
            {
              type: "text",
              text: `${quien}
Extrae los datos y responde SOLO con un JSON (sin texto ni backticks), con todas estas claves; si un dato no aparece pon "":
{"num_factura":"número de la factura tal cual aparece","fecha":"fecha de emisión DD/MM/AAAA","contraparte":"nombre o razón social del ${tipo === "ingresos" ? "cliente" : "proveedor"}","nif":"NIF/CIF de esa contraparte","concepto":"resumen corto de lo facturado (máx. 8 palabras)","base":"base imponible, número","iva":"porcentaje de IVA, número (0, 4, 10 o 21)","cuota_iva":"importe del IVA, número","total":"importe total, número"}`,
            },
          ],
        }],
      }),
    });
    const data = await response.json();
    const text = data?.content?.[0]?.text || "{}";
    let p = {};
    try { p = JSON.parse(text.replace(/```json|```/g, "").trim()); }
    catch { const m = text.match(/\{[\s\S]*\}/); try { p = m ? JSON.parse(m[0]) : {}; } catch { p = {}; } }

    // Completar lo que falte con las cuentas (base + IVA = total)
    let base = num(p.base), total = num(p.total), cuota = num(p.cuota_iva);
    let iva = num(String(p.iva || "").replace("%", ""));
    if (iva == null && base && total) iva = Math.round((total / base - 1) * 100);
    if (iva == null && base && cuota != null) iva = Math.round(cuota / base * 100);
    if (base == null && total != null && iva != null) base = total / (1 + iva / 100);
    if (base == null && total != null && cuota != null) base = total - cuota;
    if (total == null && base != null) total = base * (1 + (iva ?? 21) / 100);
    if (cuota == null && base != null && total != null) cuota = total - base;
    const ivaOk = [0, 4, 10, 21].reduce((a, b) => Math.abs(b - (iva ?? 21)) < Math.abs(a - (iva ?? 21)) ? b : a, 21);
    const f2 = n => n == null ? "" : (Math.round(n * 100) / 100).toFixed(2);

    const datos = {
      num_factura: String(p.num_factura || p.ref || "").trim(),
      fecha: fecha(p.fecha),
      contraparte: String(p.contraparte || p.descripcion || "").trim(),
      nif: String(p.nif || "").trim(),
      concepto: String(p.concepto || "").trim(),
      base: f2(base),
      iva: `${ivaOk}%`,
      cuota_iva: f2(cuota),
      total: f2(total),
    };
    return res.status(200).json({ datos, content: data.content });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
