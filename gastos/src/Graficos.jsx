import { useLayoutEffect, useRef, useState } from "react";
import { euros, nombreMes } from "./logica.js";

function useAncho() {
  const ref = useRef(null), [w, setW] = useState(0);
  useLayoutEffect(() => {
    const o = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return [ref, w];
}
function escala(max) {   // hasta 4 marcas redondas que cubran el máximo (en céntimos)
  const euro = Math.max(max / 100, 10), p = 10 ** Math.floor(Math.log10(euro / 3));
  const paso = [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => x * 4 >= euro);
  const n = Math.ceil(euro / paso);
  return { tope: n * paso * 100, marcas: Array.from({ length: n + 1 }, (_, i) => i * paso * 100) };
}

// Gasto acumulado día a día: este mes contra el anterior
export function Ritmo({ actual, anterior, hasta, mes, mesAnterior }) {
  const [ref, w] = useAncho(), [dia, setDia] = useState(null);
  const alto = 190, izq = 46, der = 10, arr = 10, abj = 22;
  const n = Math.max(actual.length, anterior.length), visto = actual.slice(0, hasta);
  const { tope, marcas } = escala(Math.max(...visto, ...anterior, 0));
  const x = (i) => izq + (i / (n - 1)) * (w - izq - der), y = (v) => arr + (1 - Math.max(v, 0) / tope) * (alto - arr - abj);
  const linea = (vs) => vs.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const mover = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setDia(Math.min(n - 1, Math.max(0, Math.round(((e.clientX - r.left - izq) / (w - izq - der)) * (n - 1)))));
  };
  const tecla = (e) => {
    const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (s) { e.preventDefault(); setDia((d) => Math.min(n - 1, Math.max(0, (d ?? hasta - 1) + s))); }
  };
  return (
    <figure ref={ref} className="grafico">
      <figcaption className="leyenda">
        <span><i className="raya acento" />{nombreMes(mes)}</span><span><i className="raya gris" />{nombreMes(mesAnterior)}</span>
      </figcaption>
      {w > 0 && (
        <svg width={w} height={alto} tabIndex={0} role="img" aria-label={`Gasto acumulado: ${euros(visto.at(-1) || 0)} en ${nombreMes(mes)}. Usa las flechas para ver cada día.`}
          onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setDia(null)} onKeyDown={tecla} onBlur={() => setDia(null)}>
          {marcas.map((m) => (
            <g key={m}><line x1={izq} x2={w - der} y1={y(m)} y2={y(m)} className={m ? "rejilla" : "base"} />
              <text x={izq - 8} y={y(m) + 4} textAnchor="end">{(m / 100).toLocaleString("es-ES", { useGrouping: "always" })}</text></g>
          ))}
          {[1, 10, 20, n].map((d) => <text key={d} x={x(d - 1)} y={alto - 5} textAnchor={d === n ? "end" : d === 1 ? "start" : "middle"}>{d}</text>)}
          <path d={linea(anterior)} className="linea gris" />
          {visto.length > 0 && <>
            <path d={`${linea(visto)}L${x(visto.length - 1)},${y(0)}L${x(0)},${y(0)}Z`} className="area" />
            <path d={linea(visto)} className="linea acento" />
            <circle cx={x(visto.length - 1)} cy={y(visto.at(-1))} r="5" className="punto" /></>}
          {dia !== null && <>
            <line x1={x(dia)} x2={x(dia)} y1={arr} y2={alto - abj} className="base" />
            {dia < anterior.length && <circle cx={x(dia)} cy={y(anterior[dia])} r="4" className="punto gris" />}
            {dia < visto.length && <circle cx={x(dia)} cy={y(visto[dia])} r="5" className="punto" />}</>}
        </svg>
      )}
      {dia !== null && (
        <div className="globo" style={{ left: Math.min(Math.max(x(dia), 85), w - 85), top: 26 }}>
          <small>Hasta el día {dia + 1}</small>
          {dia < visto.length && <div><i className="raya acento" /><b>{euros(visto[dia])}</b> <small>{nombreMes(mes, false)}</small></div>}
          {dia < anterior.length && <div><i className="raya gris" /><b>{euros(anterior[dia])}</b> <small>{nombreMes(mesAnterior, false)}</small></div>}
        </div>
      )}
    </figure>
  );
}

// Lo gastado en cada uno de los últimos meses; al tocar uno se va a ese mes
export function Meses({ datos, elegido, alElegir }) {
  const max = Math.max(...datos.map((d) => d.gastado), 1);
  return (
    <div className="meses">
      {datos.map((d) => (
        <button key={d.mes} className={d.mes === elegido ? "mes activo" : "mes"} onClick={() => alElegir(d.mes)}
          aria-label={`${nombreMes(d.mes)}: ${euros(d.gastado)}`} title={`${nombreMes(d.mes)}: ${euros(d.gastado)}`}>
          <span className="hueco"><b>{euros(d.gastado, 0)}</b><i style={{ height: `${Math.max((d.gastado / max) * 110, 2)}px` }} /></span>
          <small>{nombreMes(d.mes, false)}</small>
        </button>
      ))}
    </div>
  );
}
