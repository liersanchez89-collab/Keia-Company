import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, createVerify } from "node:crypto";
import { aCentimos, convertir, elegirSaldo } from "../servidor/convertir.js";
import { crearCliente, firmar } from "../servidor/enablebanking.js";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const pem = privateKey.export({ type: "pkcs8", format: "pem" });
const tx = (amount, mas = {}) => ({ transaction_amount: { amount, currency: "EUR" }, credit_debit_indicator: "DBIT", status: "BOOK", booking_date: "2026-12-02", ...mas });

test("céntimos exactos", () => {
  for (const [t, c] of [["1.23", 123], ["19.99", 1999], ["-5", -500], ["0.1", 10], ["1.005", 101]]) assert.equal(aCentimos(t), c);
  assert.throws(() => aCentimos("1,2"));
});
test("convertir: signo, fechas, pendientes y anulados", () => {
  const r = convertir([
    tx("10.00", { entry_reference: "1", transaction_date: "2026-12-01", creditor: { name: "Bar Sol" }, merchant_category_code: "5812" }),
    tx("-3.00", { entry_reference: "2" }),
    tx("7.00", { entry_reference: "3", credit_debit_indicator: "CRDT", debtor: { name: "Ana" } }),
    tx("4.00", { status: "PDNG", entry_reference: "4" }), tx("9.00", { status: "CNCL" }),
  ]);
  assert.deepEqual(r.map((m) => m.centimos), [-1000, -300, 700, -400]);
  assert.equal(r[0].fecha, "2026-12-01");
  assert.equal(r[0].comercio, "Bar Sol");
  assert.equal(r[2].comercio, "Ana");
  assert.ok(r[3].pendiente && r[3].ref.startsWith("p:"));
});
test("convertir: sin duplicados y sin perder compras iguales", () => {
  const cafe = tx("1.50", { remittance_information: ["CAFE"] });
  const a = convertir([cafe, cafe]);
  assert.equal(a.length, 2);
  assert.deepEqual(a.map((m) => m.ref), convertir([cafe, cafe]).map((m) => m.ref));
  assert.equal(convertir([tx("1", { entry_reference: "x" }), tx("1", { entry_reference: "x" })]).length, 1);
  assert.equal(convertir([tx("1", { entry_reference: "x" }), tx("2", { entry_reference: "x" })]).length, 2);
});
test("saldo", () => {
  const b = (balance_type, amount) => ({ balance_type, balance_amount: { amount, currency: "EUR" } });
  assert.equal(elegirSaldo([b("CLBD", "1.00"), b("ITAV", "2.00")]), 200);
  assert.equal(elegirSaldo([]), null);
});
test("firma válida, también con \\n escritos en la variable", () => {
  const [h, c, f] = firmar("app", pem.replace(/\n/g, "\\n"), 1000).split(".");
  assert.ok(createVerify("RSA-SHA256").update(`${h}.${c}`).verify(publicKey, f, "base64url"));
  assert.equal(JSON.parse(Buffer.from(h, "base64url")).kid, "app");
  assert.equal(JSON.parse(Buffer.from(c, "base64url")).exp, 1300);
});
test("cliente: pagina, corta bucles y traduce errores", async () => {
  const con = (respuestas) => { const urls = []; return [crearCliente({ appId: "a", pem, fetch: async (u) => { urls.push(u); const [s, b] = respuestas.shift(); return new Response(JSON.stringify(b), { status: s }); } }), urls]; };
  let [eb, urls] = con([[200, { transactions: [1], continuation_key: "k" }], [200, { transactions: [2] }]]);
  assert.deepEqual(await eb.movimientos("u", { desde: "2026-01-01" }), [1, 2]);
  assert.equal(urls[1].searchParams.get("continuation_key"), "k");
  [eb] = con(Array.from({ length: 3 }, () => [200, { transactions: [], continuation_key: "k" }]));
  await assert.rejects(eb.movimientos("u"), { codigo: "PAGINACION" });
  [eb] = con([[401, { error: "EXPIRED_SESSION", message: "x" }]]);
  await assert.rejects(eb.saldos("u"), (e) => e.caducado && !e.limite);
});
