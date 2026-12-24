// Cliente mínimo de Enable Banking (https://enablebanking.com/docs/api/reference/).
// Solo LECTURA de cuentas: aquí no hay ninguna llamada que pueda mover dinero.
import { createPrivateKey, createSign } from "node:crypto";

const API = "https://api.enablebanking.com";
const MAX_PAGINAS = 200;
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");

export class ErrorBanco extends Error {
  constructor(status, codigo, mensaje) {
    super(mensaje);
    this.status = status;
    this.codigo = codigo;
  }
  get caducado() {
    return ["EXPIRED_SESSION", "REVOKED_SESSION", "CLOSED_SESSION", "SESSION_DOES_NOT_EXIST"].includes(this.codigo);
  }
  get limite() {
    return this.status === 429 || this.codigo === "ASPSP_RATE_LIMIT_EXCEEDED";
  }
}

export function firmar(appId, pem, ahora = Math.floor(Date.now() / 1000)) {
  // En las variables de entorno el .pem puede acabar con "\n" escritos en vez de saltos de línea
  const clave = createPrivateKey(pem.replace(/\\n/g, "\n").trim());
  const cuerpo = `${b64({ typ: "JWT", alg: "RS256", kid: appId })}.${b64({
    iss: "enablebanking.com", aud: "api.enablebanking.com", iat: ahora, exp: ahora + 300,
  })}`;
  return `${cuerpo}.${createSign("RSA-SHA256").update(cuerpo).sign(clave).toString("base64url")}`;
}

// Cabeceras que indican al banco que la persona está delante (si no, solo deja leer unas 4 veces al día)
export function cabecerasPersona(req) {
  const h = req.headers || {};
  const ip = String(h["x-forwarded-for"] || "").split(",")[0].trim();
  if (!ip) return {};
  return {
    "Psu-Ip-Address": ip,
    "Psu-User-Agent": String(h["user-agent"] || "Mozilla/5.0"),
    "Psu-Accept": String(h.accept || "*/*"),
    "Psu-Accept-Charset": "utf-8",
    "Psu-Accept-Encoding": String(h["accept-encoding"] || "gzip"),
    "Psu-Accept-language": String(h["accept-language"] || "es-ES"),
    "Psu-Referer": String(h.referer || process.env.APP_URL || ""),
  };
}

export function crearCliente({ appId, pem, fetch: pedirHttp = fetch }) {
  async function pedir(metodo, ruta, { cuerpo, query, persona } = {}) {
    const url = new URL(API + ruta);
    for (const [k, v] of Object.entries(query || {})) if (v) url.searchParams.set(k, v);
    const r = await pedirHttp(url, {
      method: metodo,
      headers: {
        Authorization: `Bearer ${firmar(appId, pem)}`,
        Accept: "application/json",
        ...(cuerpo ? { "Content-Type": "application/json" } : {}),
        ...(persona || {}),
      },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    const txt = await r.text();
    let datos = {};
    try { datos = txt ? JSON.parse(txt) : {}; } catch { /* respuesta que no es JSON */ }
    if (!r.ok) throw new ErrorBanco(r.status, datos.error, datos.message || `Enable Banking respondió ${r.status}`);
    return datos;
  }

  return {
    bancos: async (pais) => (await pedir("GET", "/aspsps", { query: { country: pais } })).aspsps || [],
    autorizar: ({ banco, pais, state, redirect, hasta }) =>
      pedir("POST", "/auth", {
        cuerpo: {
          access: { valid_until: hasta.toISOString() },
          aspsp: { name: banco, country: pais },
          state, redirect_url: redirect, psu_type: "personal",
        },
      }),
    crearSesion: (code) => pedir("POST", "/sessions", { cuerpo: { code } }),
    borrarSesion: (id) => pedir("DELETE", `/sessions/${encodeURIComponent(id)}`),
    saldos: async (uid, persona) =>
      (await pedir("GET", `/accounts/${encodeURIComponent(uid)}/balances`, { persona })).balances || [],
    movimientos: async (uid, { desde, estrategia, persona } = {}) => {
      const filas = [], vistas = new Set();
      let clave;
      for (let i = 0; i < MAX_PAGINAS; i++) {
        const d = await pedir("GET", `/accounts/${encodeURIComponent(uid)}/transactions`, {
          persona, query: { date_from: desde, strategy: estrategia, continuation_key: clave },
        });
        filas.push(...(d.transactions || []));
        clave = d.continuation_key;
        if (!clave) return filas;
        if (vistas.has(clave)) break;
        vistas.add(clave);
      }
      throw new ErrorBanco(502, "PAGINACION", "El banco no terminó de enviar los movimientos");
    },
  };
}
