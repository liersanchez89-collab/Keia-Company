import { useEffect, useState } from 'react'

// Intro al abrir la app: fondo negro, tres iconos rápidos en el rojo de KEIA
// (chispa → llama → símbolo K) y al final el logo completo. ~2,8 s.
// Sale una vez por sesión (al abrir la app, no al cambiar de pestaña) y se salta tocando.
const ROJO = '#D94A32'
const DURACION = 2800

const css = `
@keyframes kIn  { 0%{opacity:0;transform:scale(.55)} 35%{opacity:1;transform:scale(1.08)} 55%{transform:scale(1)} 85%{opacity:1} 100%{opacity:0;transform:scale(1.15)} }
@keyframes kLogo{ 0%{opacity:0;transform:scale(.85);filter:blur(6px)} 40%{opacity:1;transform:scale(1);filter:blur(0)} 100%{opacity:1} }
@keyframes kGlow{ 0%{opacity:0} 50%{opacity:.55} 100%{opacity:0} }
@keyframes kOut { to{opacity:0;visibility:hidden} }
.k-intro{position:fixed;inset:0;z-index:100000;background:#000;display:flex;align-items:center;justify-content:center;cursor:pointer;
  animation:kOut .35s ease-in ${DURACION - 350}ms forwards}
.k-intro .k-paso{position:absolute;width:96px;height:96px;opacity:0;animation:kIn .62s cubic-bezier(.2,.8,.2,1) both}
.k-intro .k-glow{position:absolute;width:260px;height:260px;border-radius:50%;background:radial-gradient(circle, ${ROJO}55 0%, transparent 65%);opacity:0;animation:kGlow .62s ease-out both}
.k-intro .k-logo{position:absolute;width:min(62vw,320px);opacity:0;animation:kLogo .7s cubic-bezier(.2,.8,.2,1) 1.86s both}
@media (prefers-reduced-motion: reduce){ .k-intro .k-paso,.k-intro .k-glow{display:none} .k-intro .k-logo{animation:none;opacity:1} }
`

const Chispa = () => (
  <svg viewBox="0 0 96 96" className="k-paso" style={{ animationDelay: '0ms' }}>
    <path d="M48 6 L56 40 L90 48 L56 56 L48 90 L40 56 L6 48 L40 40 Z" fill={ROJO} />
    <circle cx="78" cy="18" r="4" fill={ROJO} /><circle cx="18" cy="76" r="3" fill={ROJO} />
  </svg>
)
const Llama = () => (
  <svg viewBox="0 0 96 96" className="k-paso" style={{ animationDelay: '620ms' }}>
    <path d="M48 6 C52 26 74 34 74 58 C74 76 62 90 48 90 C34 90 22 76 22 60 C22 46 30 38 36 30 C38 42 44 46 48 46 C44 34 44 20 48 6 Z" fill="none" stroke={ROJO} strokeWidth="5" strokeLinejoin="round" />
    <path d="M48 58 C54 64 58 70 56 78 C54 84 42 84 40 78 C38 70 44 66 48 58 Z" fill={ROJO} />
  </svg>
)
const Simbolo = () => (
  <img src="/keia-simbolo.svg" alt="" className="k-paso" style={{ animationDelay: '1240ms' }} />
)

export default function Intro() {
  const [visible, setVisible] = useState(() => {
    try { return !sessionStorage.getItem('keia_intro_vista') } catch { return true }
  })
  useEffect(() => {
    if (!visible) return
    try { sessionStorage.setItem('keia_intro_vista', '1') } catch {}
    const t = setTimeout(() => setVisible(false), DURACION)
    return () => clearTimeout(t)
  }, [visible])
  if (!visible) return null
  return (
    <div className="k-intro" onClick={() => setVisible(false)} title="Toca para saltar">
      <style>{css}</style>
      {[0, 620, 1240].map(d => <div key={d} className="k-glow" style={{ animationDelay: `${d}ms` }} />)}
      <Chispa />
      <Llama />
      <Simbolo />
      <img src="/keia-logo-negativo.svg" alt="KEIA" className="k-logo" />
    </div>
  )
}
