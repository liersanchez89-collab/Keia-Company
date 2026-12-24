import { useEffect, useState } from "react";
import { banco, sb } from "./datos.js";
import { aCSV, CAT, euros, filasAMovimientos, isoLocal, leerTabla, nombreDe, repetidos } from "./logica.js";

function Banco({ recargar, avisar }) {
  const [cx, setCx] = useState(null), [fallo, setFallo] = useState(null);
  const [bancos, setBancos] = useState(null), [elegido, setElegido] = useState(""), [ocupado, setOcupado] = useState("");
  const ver = () => banco("estado").then((d) => { setCx(d.conexiones); setFallo(null); }, setFallo);
  useEffect(() => { ver(); }, []);
  const hacer = async (que, fn) => {
    setOcupado(que);
    try { await fn(); } catch (e) { avisar(e.message, true); } finally { setOcupado(""); }
  };
  if (fallo) return (
    <div className="aviso">
      <b>{fallo.message}</b>
      {fallo.sinConfigurar && <p>Faltan en Vercel: {fallo.faltan.join(", ")}. Los pasos están en el README.</p>}
      <button onClick={ver}>Reintentar</button>
    </div>
  );
  if (!cx) return <p className="suave">Cargando…</p>;
  return <>
    {cx.map((c) => {
      const dias = Math.ceil((new Date(c.valido_hasta) - Date.now()) / 864e5), mal = c.estado === "caducada" || dias <= 0;
      return (
        <div key={c.id} className="fila">
          <div className="crece">
            <b>{c.banco}</b>
            <small className={mal || c.error ? "mal" : ""}>{mal ? "⚠ Permiso caducado: vuelve a conectarlo abajo" : c.error ? `⚠ ${c.error}` : `Conectado · el permiso dura ${dias} días más`}</small>
          </div>
          <button className="plano" disabled={!!ocupado} onClick={() => confirm(`¿Desconectar ${c.banco}? Los movimientos que ya tienes se quedan.`) &&
            hacer("quitar", async () => { await banco("desconectar", { id: c.id }); await ver(); await recargar(); })}>Desconectar</button>
        </div>
      );
    })}
    {cx.length > 0 && <button className="principal" disabled={!!ocupado} onClick={() => hacer("sync", async () => {
      const d = await banco("sincronizar"); await recargar(); await ver();
      avisar(d.error || "Movimientos actualizados", !!d.error);
    })}>{ocupado === "sync" ? "Actualizando…" : "Actualizar ahora"}</button>}
    {!bancos
      ? <button disabled={!!ocupado} className={cx.length ? "" : "principal"} onClick={() => hacer("bancos", async () => setBancos((await banco("bancos")).bancos))}>
          {ocupado === "bancos" ? "Buscando bancos…" : cx.length ? "Conectar o renovar un banco" : "Conectar mi tarjeta"}</button>
      : <form onSubmit={(e) => { e.preventDefault(); hacer("ir", async () => { location.href = (await banco("conectar", { banco: elegido })).url; }); }}>
          <label>Banco de tu tarjeta
            <select required value={elegido} onChange={(e) => setElegido(e.target.value)}>
              <option value="">Elige…</option>{bancos.map((b) => <option key={b}>{b}</option>)}
            </select></label>
          <p className="suave">Irás a la página de tu banco para autorizar la lectura. Tu contraseña del banco no pasa por esta app.</p>
          <button className="principal" disabled={!!ocupado}>{ocupado === "ir" ? "Abriendo el banco…" : "Ir a mi banco"}</button>
        </form>}
  </>;
}

function Importar({ movs, api, recargar, avisar }) {
  const [tabla, setTabla] = useState(null), [invertir, setInvertir] = useState(false), [pegar, setPegar] = useState(false), [ocupado, setOcupado] = useState(false);
  const leer = (texto) => {
    const t = leerTabla(texto);
    if (!t) return avisar("No encuentro fechas e importes ahí. ¿Es el extracto de movimientos?", true);
    setTabla(t); setPegar(false); setInvertir(false);
  };
  const abrir = async (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    if (/\.(xlsx?|pdf|ods)$/i.test(f.name)) { setPegar(true); return avisar("Ese formato no se lee directamente: ábrelo, copia las filas y pégalas aquí.", true); }
    const b = await f.arrayBuffer();
    let t;
    try { t = new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { t = new TextDecoder("windows-1252").decode(b); }
    leer(t);
  };
  if (!tabla) return <>
    <div className="botones">
      <label className="boton">Elegir archivo CSV<input type="file" hidden onChange={abrir} /></label>
      <button onClick={() => setPegar(!pegar)}>Pegar desde Excel</button>
    </div>
    {pegar && <form onSubmit={(e) => { e.preventDefault(); leer(e.target.t.value); }}>
      <label>Copia las filas en Excel, con la de los títulos, y pégalas<textarea name="t" rows="6" required /></label><button className="principal">Leer</button></form>}
  </>;

  const { movs: leidos, saltadas } = filasAMovimientos(tabla, invertir);
  const hay = new Set(movs.filter((m) => m.cuenta_id === "importado").map((m) => m.ref));
  const sinVer = leidos.filter((m) => !hay.has(m.ref));
  const dobles = new Set(repetidos(sinVer, movs.filter((m) => m.cuenta_id !== "importado")));
  const nuevos = sinVer.filter((m) => !dobles.has(m));
  const col = (k, txt) => (
    <label>{txt}<select value={tabla.cols[k]} onChange={(e) => setTabla({ ...tabla, cols: { ...tabla.cols, [k]: Number(e.target.value) } })}>
      <option value={-1}>—</option>{tabla.cabecera.map((c, i) => <option key={i} value={i}>{c || `Columna ${i + 1}`}</option>)}</select></label>
  );
  return <>
    <div className="tres">{col("fecha", "Fecha")}{col("concepto", "Concepto")}{tabla.cols.cargo >= 0 && tabla.cols.importe < 0 ? <>{col("cargo", "Cargo")}{col("abono", "Abono")}</> : col("importe", "Importe")}</div>
    <label className="check"><input type="checkbox" checked={invertir} onChange={(e) => setInvertir(e.target.checked)} />Las compras vienen en positivo (pasa en algunos extractos de tarjeta)</label>
    {nuevos.slice(0, 4).map((m) => <div key={m.ref} className="fila"><div className="crece"><b>{nombreDe(m)}</b><small>{m.fecha.split("-").reverse().join("/")}</small></div><span className="num">{euros(m.centimos)}</span></div>)}
    <p className="suave">{nuevos.length} movimientos nuevos{leidos.length > nuevos.length && `, ${leidos.length - nuevos.length} que ya tienes`}{saltadas > 0 && `, ${saltadas} filas sin fecha o importe`}.</p>
    <div className="botones">
      <button className="principal" disabled={!nuevos.length || ocupado} onClick={async () => {
        setOcupado(true);
        try { await api.insertar(nuevos); await recargar(); setTabla(null); avisar(`${nuevos.length} movimientos importados`); }
        catch (e) { avisar(`No se ha importado: ${e.message}`, true); } finally { setOcupado(false); }
      }}>Importar {nuevos.length}</button>
      <button onClick={() => setTabla(null)}>Cancelar</button>
    </div>
  </>;
}

export default function Ajustes({ datos, movs, api, recargar, avisar, enDemo }) {
  const importados = movs.filter((m) => m.cuenta_id === "importado");
  const dobles = repetidos(importados, movs.filter((m) => m.cuenta_id !== "importado" && m.cuenta_id !== "manual"));
  const exportar = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([aCSV(movs)], { type: "text/csv" }));
    a.download = `mis-gastos-${isoLocal()}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return <>
    <section className="tarjeta"><h2>Tarjeta y cuentas</h2>
      {datos.cuentas.map((c) => (
        <div key={c.id} className="fila"><div className="crece"><b>{c.nombre}</b><small>{c.ultima_sync ? `Actualizada ${new Date(c.ultima_sync).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}` : "Sin movimientos todavía"}</small></div>
          {c.saldo !== null && <span className="num">{(c.saldo / 100).toLocaleString("es-ES", { style: "currency", currency: c.moneda || "EUR", useGrouping: "always" })}</span>}</div>
      ))}
      {enDemo ? <p className="suave">En la demostración no se conecta ningún banco.</p>
        : sb ? <Banco recargar={recargar} avisar={avisar} />
        : <p className="suave">Para conectar la tarjeta hay que publicar la app y configurarla una vez (pasos en el README). Mientras tanto puedes importar el extracto de tu banco.</p>}
    </section>
    {dobles.length > 0 && <section className="tarjeta aviso"><b>{dobles.length} movimientos importados parecen repetidos</b>
      <p>Tienen el mismo importe y casi la misma fecha que otros que ya han llegado del banco.</p>
      <button onClick={async () => {
        if (!confirm(`¿Borrar los ${dobles.length} importados? Se quedan los del banco.`)) return;
        try { await api.borrar(dobles.map((m) => m.id)); await recargar(); } catch (e) { avisar(e.message, true); }
      }}>Borrar los repetidos</button></section>}
    {!enDemo && <section className="tarjeta"><h2>Importar extracto</h2>
      <p className="suave">Descarga los movimientos desde la web de tu banco. Puedes repetirlo: los que ya estén no se duplican.</p>
      <Importar {...{ movs, api, recargar, avisar }} /></section>}
    {datos.reglas.length > 0 && <section className="tarjeta"><h2>Categorías que has enseñado</h2>
      {datos.reglas.map((r) => <div key={r.patron} className="fila"><div className="crece"><b>{r.patron}</b><small>{CAT[r.categoria]?.nombre}</small></div>
        <button className="plano" onClick={async () => { try { await api.regla(r.patron, null); await recargar(); } catch (e) { avisar(e.message, true); } }}>Olvidar</button></div>)}</section>}
    <section className="tarjeta"><h2>Tus datos</h2>
      <div className="botones"><button onClick={exportar} disabled={!movs.length}>Exportar a Excel (CSV)</button>
        {sb && !enDemo && <button onClick={() => sb.auth.signOut()}>Cerrar sesión</button>}</div></section>
  </>;
}
