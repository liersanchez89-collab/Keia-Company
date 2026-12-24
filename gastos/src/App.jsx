import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { almacen, banco, demo, sb } from "./datos.js";
import { acumulado, CAT, CATEGORIAS, categoriaDe, claveComercio, DE_GASTO, diasDe, euros, isoLocal, leerImporte, mayus, nombreDe, nombreMes, resumenMes, sumarMeses } from "./logica.js";
import { Meses, Ritmo } from "./Graficos.jsx";
import Ajustes from "./Ajustes.jsx";

const importeDe = (m) => (m.moneda === "EUR" ? euros(m.centimos) : (m.centimos / 100).toLocaleString("es-ES", { style: "currency", currency: m.moneda }));
const plano = (e) => e.message || "Algo ha fallado";

function Entrar() {
  const [error, setError] = useState(""), [ocupado, setOcupado] = useState(false);
  return (
    <main className="entrar"><img src="/icono.svg" alt="" /><h1>Mis gastos</h1>
      <form onSubmit={async (e) => {
        e.preventDefault(); setOcupado(true); setError("");
        const { error } = await sb.auth.signInWithPassword({ email: e.target.email.value.trim(), password: e.target.clave.value });
        setOcupado(false);
        if (error) setError(/invalid login/i.test(error.message) ? "El correo o la contraseña no son correctos." : error.message);
      }}>
        <label>Correo<input name="email" type="email" autoComplete="username" required /></label>
        <label>Contraseña<input name="clave" type="password" autoComplete="current-password" required /></label>
        {error && <p className="mal" role="alert">{error}</p>}
        <button className="principal" disabled={ocupado}>{ocupado ? "Entrando…" : "Entrar"}</button>
      </form>
    </main>
  );
}

function Fila({ m, abrir }) {
  return (
    <button className="fila mov" onClick={() => abrir(m)}>
      <span className="icono" aria-hidden="true">{CAT[m.cat].icono}</span>
      <span className="crece"><b>{nombreDe(m)}</b><small>{CAT[m.cat].nombre}{m.pendiente && " · Pendiente"}{m.nota && ` · ${m.nota}`}</small></span>
      <span className={m.centimos > 0 ? "num mas" : "num"}>{m.centimos > 0 && "+"}{importeDe(m)}</span>
    </button>
  );
}

function Resumen({ movs, mes, setMes, hoy, verCategoria }) {
  const esActual = mes === hoy.slice(0, 7), dia = esActual ? Number(hoy.slice(8)) : 31, previo = sumarMeses(mes, -1);
  const r = useMemo(() => resumenMes(movs, mes), [movs, mes]);
  const antes = useMemo(() => resumenMes(movs, previo, dia), [movs, previo, dia]);
  const ultimos = useMemo(() => Array.from({ length: 6 }, (_, i) => sumarMeses(hoy.slice(0, 7), i - 5)).map((x) => ({ mes: x, gastado: resumenMes(movs, x).gastado })), [movs, hoy]);
  const dif = r.gastado - antes.gastado, cats = Object.entries(r.porCategoria).filter(([, c]) => c).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...cats.map((c) => c[1]), 1);
  const otras = movs.filter((m) => m.fecha.startsWith(mes) && m.moneda !== "EUR").length;
  return <>
    <section className="tarjeta cabeza">
      <p>{esActual ? "Llevas gastado" : "Gastaste"}</p>
      <strong className="heroe">{euros(r.gastado)}</strong>
      {antes.gastado > 0 && <p>{dif === 0 ? "Lo mismo" : <><b>{euros(Math.abs(dif))} {dif > 0 ? "más" : "menos"}</b></>} que {esActual ? "a estas alturas de" : "en"} {nombreMes(previo).toLowerCase()}</p>}
      <dl><div><dt>Ingresos</dt><dd>{euros(r.ingresado)}</dd></div><div><dt>{r.ingresado >= r.gastado ? "Te queda" : "Te falta"}</dt><dd>{euros(Math.abs(r.ingresado - r.gastado))}</dd></div></dl>
      {otras > 0 && <p className="suave">{otras} movimientos en otra moneda no están sumados.</p>}
    </section>
    <section className="tarjeta"><h2>Ritmo del mes</h2>
      <Ritmo actual={acumulado(movs, mes)} anterior={acumulado(movs, previo)} hasta={Math.min(dia, diasDe(mes))} mes={mes} mesAnterior={previo} /></section>
    <section className="tarjeta"><h2>En qué se va</h2>
      {cats.length === 0 && <p className="suave">No hay gastos en {nombreMes(mes).toLowerCase()}.</p>}
      {cats.map(([id, c]) => (
        <button key={id} className="cat" onClick={() => verCategoria(id)}>
          <span><span aria-hidden="true">{CAT[id].icono}</span> {CAT[id].nombre}</span>
          <span className="num"><b>{euros(c)}</b><small>{r.gastado > 0 && c > 0 ? `${Math.round((c / r.gastado) * 100)} %` : ""}</small></span>
          <i style={{ width: `${Math.max((c / max) * 100, 0.5)}%` }} />
        </button>
      ))}
    </section>
    <section className="tarjeta"><h2>Últimos seis meses</h2><Meses datos={ultimos} elegido={mes} alElegir={setMes} /></section>
  </>;
}

function Movimientos({ movs, mes, abrir, filtro, setFiltro }) {
  const [q, setQ] = useState(""), [tope, setTope] = useState(100);
  // Al buscar se mira en todos los meses
  const lista = useMemo(() => {
    const t = mayus(q.trim());
    return movs.filter((m) => (t ? mayus(`${m.comercio} ${m.concepto} ${m.nota}`).includes(t) : m.fecha.startsWith(mes)) && (!filtro || m.cat === filtro))
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
  }, [movs, mes, q, filtro]);
  useEffect(() => setTope(100), [mes, q, filtro]);
  const dias = Object.entries(Object.groupBy ? Object.groupBy(lista.slice(0, tope), (m) => m.fecha) : lista.slice(0, tope).reduce((o, m) => ((o[m.fecha] ||= []).push(m), o), {}));
  return <>
    <div className="filtros">
      <input type="search" placeholder="Buscar…" aria-label="Buscar en todos los meses" value={q} onChange={(e) => setQ(e.target.value)} />
      <select aria-label="Categoría" value={filtro} onChange={(e) => setFiltro(e.target.value)}><option value="">Todas</option>{CATEGORIAS.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select>
    </div>
    {!lista.length && <p className="vacio">No hay movimientos que mostrar.</p>}
    {dias.map(([f, ms]) => (
      <section key={f} className="tarjeta dia"><h3>{new Date(`${f}T12:00`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", ...(q && { year: "numeric" }) })}</h3>
        {ms.map((m) => <Fila key={m.id} m={m} abrir={abrir} />)}</section>
    ))}
    {lista.length > tope && <button onClick={() => setTope(tope + 200)}>Ver más ({lista.length - tope})</button>}
  </>;
}

function Limites({ movs, mes, presupuestos, guardar }) {
  const { porCategoria } = resumenMes(movs, mes);
  const de = Object.fromEntries(presupuestos.map((p) => [p.categoria, p.centimos]));
  const orden = [...DE_GASTO].sort((a, b) => !!de[b.id] - !!de[a.id]);
  return <section className="tarjeta"><h2>Límite al mes por categoría</h2>
    <p className="suave">Escribe cuánto quieres gastar como mucho. Déjalo vacío para quitar el límite.</p>
    {orden.map((c) => {
      const g = Math.max(porCategoria[c.id] || 0, 0), l = de[c.id], pct = l ? (g / l) * 100 : 0;
      const nivel = pct > 100 ? "pasado" : pct >= 80 ? "cerca" : "";
      return (
        <div key={c.id} className="limite">
          <label><span className="crece"><span aria-hidden="true">{c.icono}</span> {c.nombre}</span>
            <input key={l || 0} inputMode="decimal" placeholder="Sin límite" defaultValue={l ? (l / 100).toString().replace(".", ",") : ""}
              onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
              onBlur={(e) => { const v = leerImporte(e.target.value); if (e.target.value.trim() && !(v > 0)) { e.target.value = l ? String(l / 100).replace(".", ",") : ""; return; } if ((v || 0) !== (l || 0)) guardar(c.id, v); }} /><span>€</span></label>
          {l && <><div className={`medidor ${nivel}`}><i style={{ width: `${Math.min(pct, 100)}%` }} /></div>
            <small>{euros(g)} gastados · {pct > 100 ? <b className="mal">⚠ {euros(g - l)} por encima</b> : <>{nivel === "cerca" && "⚠ solo "}quedan {euros(l - g)}</>}</small></>}
        </div>
      );
    })}</section>;
}

function Hoja({ titulo, cerrar, children }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  return <dialog ref={ref} onClose={cerrar} onClick={(e) => e.target === ref.current && ref.current.close()} aria-label={titulo}>
    <div className="hoja"><header><h2>{titulo}</h2><button className="plano" onClick={() => ref.current.close()}>Cerrar</button></header>{children}</div></dialog>;
}

function Editar({ m, api, hecho }) {
  const [cat, setCat] = useState(m.cat), [siempre, setSiempre] = useState(!!m.pendiente), [nota, setNota] = useState(m.nota || "");
  const patron = claveComercio(m), propio = m.cuenta_id === "manual" || m.cuenta_id === "importado";
  return <form onSubmit={(e) => { e.preventDefault(); hecho(async () => {
    if (siempre && cat !== m.cat) { await api.regla(patron, cat); await api.cambiar(m.id, { categoria: null, nota }); }
    else await api.cambiar(m.id, { nota, ...(cat !== m.cat && { categoria: cat }) });
  }, "Guardado"); }}>
    <p className="grande">{importeDe(m)}</p>
    <p className="suave">{m.fecha.split("-").reverse().join("/")}{m.concepto && m.concepto !== nombreDe(m) && ` · ${m.concepto}`}</p>
    <label>Categoría<select value={cat} onChange={(e) => setCat(e.target.value)}>{CATEGORIAS.map((c) => <option key={c.id} value={c.id}>{c.icono} {c.nombre}</option>)}</select></label>
    {m.pendiente ? <p className="suave">Está pendiente de cobro, así que la categoría se guarda para todos los de «{patron}».</p>
      : <label className="check"><input type="checkbox" checked={siempre} onChange={(e) => setSiempre(e.target.checked)} />Usar esta categoría siempre para «{patron}»</label>}
    {!m.pendiente && <label>Nota<input value={nota} maxLength={200} onChange={(e) => setNota(e.target.value)} /></label>}
    <button className="principal">Guardar</button>
    {propio && <button type="button" className="plano mal" onClick={() => confirm("¿Borrar este movimiento?") && hecho(() => api.borrar([m.id]), "Borrado")}>Borrar movimiento</button>}
  </form>;
}

function Nuevo({ api, hecho, hoy }) {
  const [tipo, setTipo] = useState("gasto"), [error, setError] = useState("");
  return <form onSubmit={(e) => {
    e.preventDefault();
    const f = e.target, c = Math.abs(leerImporte(f.importe.value) || 0);
    if (!c) return setError("Escribe un importe, por ejemplo 12,50");
    hecho(() => api.insertar([{ cuenta_id: "manual", ref: crypto.randomUUID(), fecha: f.fecha.value, centimos: tipo === "gasto" ? -c : c, moneda: "EUR",
      comercio: f.concepto.value.trim(), concepto: "", categoria: tipo === "ingreso" ? "ingresos" : f.cat.value || null }]), "Añadido");
  }}>
    <div className="segmento" role="group" aria-label="Tipo">{["gasto", "ingreso"].map((t) => <button key={t} type="button" aria-pressed={tipo === t} onClick={() => setTipo(t)}>{t === "gasto" ? "Gasto" : "Ingreso"}</button>)}</div>
    <label>Importe (€)<input name="importe" inputMode="decimal" placeholder="0,00" autoFocus required /></label>
    {error && <p className="mal" role="alert">{error}</p>}
    <label>Concepto<input name="concepto" required maxLength={120} /></label>
    <label>Fecha<input name="fecha" type="date" defaultValue={hoy} required /></label>
    {tipo === "gasto" && <label>Categoría<select name="cat"><option value="">Automática</option>{DE_GASTO.map((c) => <option key={c.id} value={c.id}>{c.icono} {c.nombre}</option>)}</select></label>}
    <button className="principal">Añadir</button>
  </form>;
}

const TABS = [["resumen", "Resumen"], ["movimientos", "Movimientos"], ["limites", "Límites"], ["ajustes", "Ajustes"]];

function Panel() {
  const [api, setApi] = useState(almacen), enDemo = api !== almacen;
  const [datos, setDatos] = useState(null), [fallo, setFallo] = useState("");
  const [tab, setTab] = useState("resumen"), [filtro, setFiltro] = useState("");
  const [hoy, setHoy] = useState(isoLocal()), [mes, setMes] = useState(hoy.slice(0, 7));
  const [hoja, setHoja] = useState(null), [aviso, setAviso] = useState(null);
  const avisar = useCallback((texto, mal) => setAviso({ texto, mal }), []);
  useEffect(() => { if (aviso) { const t = setTimeout(() => setAviso(null), aviso.mal ? 8000 : 3000); return () => clearTimeout(t); } }, [aviso]);

  const recargar = useCallback(async () => {
    try { setDatos(await api.cargar()); setFallo(""); } catch (e) { setFallo(plano(e)); }
  }, [api]);
  useEffect(() => { recargar(); }, [recargar]);
  useEffect(() => {   // la app puede quedarse abierta de un día para otro
    const f = () => { if (!document.hidden) { setHoy(isoLocal()); recargar(); } };
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, [recargar]);

  useEffect(() => {   // vuelta desde la página del banco
    const p = new URLSearchParams(location.search);
    if (!sb || !p.get("state") || !(p.get("code") || p.get("error"))) return;
    history.replaceState(null, "", location.pathname);     // el código solo vale una vez
    setTab("ajustes");
    if (p.get("error")) return avisar("No se ha dado el permiso en el banco. Puedes intentarlo otra vez.", true);
    setAviso({ texto: "Trayendo tus movimientos del banco…", fijo: true });
    banco("finalizar", { code: p.get("code"), state: p.get("state") })
      .then((d) => avisar(d.error || `Tarjeta conectada: ${d.leidos} movimientos`, !!d.error), (e) => avisar(plano(e), true))
      .finally(() => { recargar(); setVuelta((n) => n + 1); });
  }, []);
  const [vuelta, setVuelta] = useState(0);

  const movs = useMemo(() => {
    if (!datos) return [];
    const reglas = new Map(datos.reglas.map((r) => [r.patron, r.categoria]));
    return datos.movimientos.map((m) => ({ ...m, cat: categoriaDe(m, reglas) }));
  }, [datos]);

  const hecho = async (fn, texto) => {
    try { await fn(); setHoja(null); avisar(texto); await recargar(); } catch (e) { avisar(`No se ha guardado: ${plano(e)}`, true); }
  };
  const irA = (t) => { setTab(t); setFiltro(""); scrollTo(0, 0); };

  if (!datos) return <main className="entrar">{fallo ? <><p className="mal">No se han podido cargar tus datos: {fallo}</p><button onClick={recargar}>Reintentar</button></> : <p className="suave">Cargando…</p>}</main>;
  const vacio = !movs.length && tab !== "ajustes";
  return (
    <div className="app">
      <nav aria-label="Secciones">{TABS.map(([id, t]) => <button key={id} aria-current={tab === id ? "page" : undefined} onClick={() => irA(id)}>{t}</button>)}</nav>
      <main>
        {enDemo && <div className="cinta">Datos de ejemplo <button className="plano" onClick={() => { setDatos(null); setApi(almacen); }}>Salir</button></div>}
        {fallo && <div className="cinta mal">Sin conexión: puede que no veas lo último. <button className="plano" onClick={recargar}>Reintentar</button></div>}
        {tab === "ajustes" ? <h1>Ajustes</h1> : !vacio && <div className="selector">
          <button aria-label="Mes anterior" onClick={() => setMes(sumarMeses(mes, -1))}>‹</button><h1>{nombreMes(mes)}</h1>
          <button aria-label="Mes siguiente" disabled={mes >= hoy.slice(0, 7)} onClick={() => setMes(sumarMeses(mes, 1))}>›</button></div>}
        {vacio && <section className="tarjeta bienvenida"><h1>Empieza por traer tus movimientos</h1>
          <p>{sb ? "Conecta tu tarjeta y se apuntarán solos cada día. También puedes importar el extracto del banco o apuntarlos a mano." : "Importa el extracto de tu banco o apúntalos a mano. De momento se guardan solo en este navegador."}</p>
          <div className="botones"><button className="principal" onClick={() => irA("ajustes")}>{sb ? "Conectar mi tarjeta" : "Importar extracto"}</button>
            <button onClick={() => setApi(demo())}>Ver con datos de ejemplo</button></div></section>}
        {!vacio && tab === "resumen" && <Resumen {...{ movs, mes, setMes, hoy }} verCategoria={(id) => { irA("movimientos"); setFiltro(id); }} />}
        {!vacio && tab === "movimientos" && <Movimientos {...{ movs, mes, filtro, setFiltro }} abrir={(m) => setHoja({ m })} />}
        {!vacio && tab === "limites" && <Limites movs={movs} mes={mes} presupuestos={datos.presupuestos} guardar={(c, v) => hecho(() => api.presupuesto(c, v), v ? "Límite guardado" : "Límite quitado")} />}
        {tab === "ajustes" && <Ajustes key={vuelta} {...{ datos, movs, api, recargar, avisar, enDemo }} />}
      </main>
      {tab !== "ajustes" && <button className="mas-boton" onClick={() => setHoja({ nuevo: true })}>+ Apuntar</button>}
      {hoja && <Hoja titulo={hoja.nuevo ? "Apuntar movimiento" : nombreDe(hoja.m)} cerrar={() => setHoja(null)}>
        {hoja.nuevo ? <Nuevo {...{ api, hecho, hoy }} /> : <Editar m={hoja.m} {...{ api, hecho }} />}</Hoja>}
      {aviso && <div className={aviso.mal ? "globito mal" : "globito"} role="status" popover="manual" ref={(el) => el && !el.matches(":popover-open") && el.showPopover()}>{aviso.texto}</div>}
    </div>
  );
}

export default function App() {
  const [sesion, setSesion] = useState(sb ? undefined : true);
  useEffect(() => {
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => setSesion(data.session?.user.id || null));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSesion(s?.user.id || null));
    return () => data.subscription.unsubscribe();
  }, []);
  if (sesion === undefined) return null;
  return sesion ? <Panel key={sesion} /> : <Entrar />;
}
