import test from "node:test";
import assert from "node:assert/strict";
import * as L from "../src/logica.js";

const mov = (fecha, centimos, comercio, mas = {}) => ({ fecha, centimos, comercio, concepto: "", moneda: "EUR", ...mas });
const conCat = (ms, reglas = new Map()) => ms.map((m) => ({ ...m, cat: L.categoriaDe(m, reglas) }));

test("importes españoles e ingleses", () => {
  for (const [t, c] of [["1.234,56", 123456], ["-12,5", -1250], ["1,234.56", 123456], ["12.50", 1250], ["1.234", 123400], ["1.234.567", 123456700],
    ["12,50-", -1250], ["(3,00)", -300], ["−45,10 €", -4510], ["0,05", 5], ["+7", 700], ["", null], ["abc", null]])
    assert.equal(L.leerImporte(t), c, t);
});
test("fechas", () => {
  assert.equal(L.leerFecha("03/12/2026"), "2026-12-03");
  assert.equal(L.leerFecha("2026-12-03T10:00"), "2026-12-03");
  assert.equal(L.leerFecha("3-1-26"), "2026-01-03");
  assert.equal(L.leerFecha("31/02/2026"), null);
  assert.equal(L.sumarMeses("2026-01", -1), "2025-12");
  assert.equal(L.diasDe("2028-02"), 29);
});
test("categorías: tipo de comercio, nombre, regla tuya, elección a mano", () => {
  const m = mov("2026-12-01", -1000, "COMPRA TARJ. 5402XXXXXXXX1234 MERCADONA 3421 BILBAO");
  assert.equal(L.claveComercio(m), "MERCADONA BILBAO");
  assert.equal(L.nombreDe(m), "Mercadona Bilbao");
  assert.equal(L.nombreDe(mov("2026-12-01", -1, "Bar Iruña")), "Bar Iruña");
  assert.equal(L.categoriaDe(m), "super");
  assert.equal(L.categoriaDe(m, new Map([["MERCADONA BILBAO", "casa"]])), "casa");
  assert.equal(L.categoriaDe({ ...m, categoria: "ocio" }, new Map([["MERCADONA BILBAO", "casa"]])), "ocio");
  assert.equal(L.categoriaDe(mov("2026-12-01", -500, "XYZ", { mcc: "5812" })), "restaurantes");
  assert.equal(L.categoriaDe(mov("2026-12-01", 500, "Nómina")), "ingresos");
  assert.equal(L.categoriaDe(mov("2026-12-01", 500, "Devolución Zara")), "compras");
  assert.equal(L.categoriaDe(mov("2026-12-01", -90000, "LIQUIDACION TARJETA CREDITO")), "traspasos");
  assert.equal(L.categoriaDe(mov("2026-12-01", -900, "PAGO CON TARJETA EN Bar Iruña")), "restaurantes");
});
test("resumen: las devoluciones restan, los traspasos y otras monedas no cuentan", () => {
  const ms = conCat([mov("2026-12-01", -5000, "ZARA"), mov("2026-12-03", 2000, "DEVOLUCION ZARA"), mov("2026-12-02", -90000, "TRASPASO a ahorro"),
    mov("2026-12-02", 150000, "Nomina"), mov("2026-12-20", -1000, "LIDL"), mov("2026-12-20", -9999, "LIDL", { moneda: "USD" }), mov("2026-11-20", -700, "LIDL")]);
  assert.deepEqual(L.resumenMes(ms, "2026-12"), { gastado: 4000, ingresado: 150000, porCategoria: { compras: 3000, super: 1000 } });
  assert.equal(L.resumenMes(ms, "2026-12", 10).gastado, 3000);
  assert.equal(L.acumulado(ms, "2026-12").at(-1), 4000);
});
test("CSV con líneas previas, separador ; y columnas típicas", () => {
  const t = L.leerTabla('Extracto de cuenta\nTitular;Yo\n\nFecha operación;Fecha valor;Concepto;Importe;Saldo\n01/12/2026;02/12/2026;"Bar ""El; Sol""";-3,20;100,00\n01/12/2026;02/12/2026;"Bar ""El; Sol""";-3,20;96,80\nTotal;;;;\n');
  const { movs, saltadas } = L.filasAMovimientos(t);
  assert.equal(movs.length, 2);
  assert.equal(saltadas, 1);
  assert.equal(movs[0].concepto, 'Bar "El; Sol"');
  assert.equal(movs[0].centimos, -320);
  assert.equal(movs[0].fecha, "2026-12-01");
  assert.notEqual(movs[0].ref, movs[1].ref);
  assert.deepEqual(L.filasAMovimientos(t).movs.map((m) => m.ref), movs.map((m) => m.ref));
});
test("CSV con coma y decimales, cargo/abono, y pegado sin títulos", () => {
  let r = L.filasAMovimientos(L.leerTabla("Date,Description,Amount\n2026-12-01,Coffee,-2.50\n"));
  assert.equal(r.movs[0].centimos, -250);
  r = L.filasAMovimientos(L.leerTabla("Fecha\tConcepto\tCargo\tAbono\n01/12/2026\tLuz\t45,00\t\n02/12/2026\tNómina\t\t1.200,00"));
  assert.deepEqual(r.movs.map((m) => m.centimos), [-4500, 120000]);
  r = L.filasAMovimientos(L.leerTabla("01/12/2026\tMercadona\t-12,00\t300,00\n02/12/2026\tLidl\t-8,00\t292,00"));
  assert.deepEqual(r.movs.map((m) => m.centimos), [-1200, -800]);
  assert.equal(L.leerTabla("hola"), null);
});
test("repetidos entre extracto y banco, de uno en uno", () => {
  const banco = [mov("2026-12-02", -500, "a"), mov("2026-12-10", -500, "a")];
  assert.equal(L.repetidos([mov("2026-12-01", -500, "x"), mov("2026-12-01", -500, "y"), mov("2026-12-20", -500, "z")], banco).length, 1);
});
test("lo exportado se vuelve a importar igual", () => {
  const ms = conCat([mov("2026-12-01", -123456, "=SUMA(1)"), mov("2026-12-02", 5, 'Ana "x"', { categoria: "ocio" })]);
  const { movs } = L.filasAMovimientos(L.leerTabla(L.aCSV(ms)));
  assert.deepEqual(movs.map((m) => m.centimos), [-123456, 5]);
  assert.equal(movs[0].comercio, "'=SUMA(1)");
  assert.equal(movs[1].categoria, "ocio");
});
