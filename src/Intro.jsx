import { useEffect, useRef, useState } from 'react'
import { perfil } from './perfil.js'

// Intro al abrir la app (solo para Lier): el vídeo de public/intro/intro.mp4 con su sonido
// y al final el logo de KEIA. Sale una vez por sesión y se salta tocando la pantalla.
// Si el navegador no deja reproducir con sonido sin tocar antes, sale "Toca para empezar".
const SOLO_PARA = ['Lier']
const LOGO_MS = 1400

const css = `
@keyframes kLogo{ 0%{opacity:0;transform:scale(.85);filter:blur(6px)} 40%{opacity:1;transform:scale(1);filter:blur(0)} 100%{opacity:1} }
@keyframes kOut { to{opacity:0;visibility:hidden} }
.k-intro{position:fixed;inset:0;z-index:100000;background:#000;display:flex;align-items:center;justify-content:center;cursor:pointer}
.k-intro.saliendo{animation:kOut .35s ease-in forwards}
.k-intro video{width:min(92vw,560px);height:auto;display:block}
.k-intro .k-logo{width:min(62vw,320px);animation:kLogo .7s cubic-bezier(.2,.8,.2,1) both}
.k-intro .k-toca{position:absolute;bottom:12%;left:50%;transform:translateX(-50%);color:#fff;font:600 13px Inter,Arial,sans-serif;
  background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);border-radius:99px;padding:9px 18px;white-space:nowrap}
`

export default function Intro() {
  const [fase, setFase] = useState(() => {
    if (!SOLO_PARA.includes(perfil.nombre)) return 'fin'
    try { return sessionStorage.getItem('keia_intro_vista') ? 'fin' : 'video' } catch { return 'video' }
  })
  const [bloqueado, setBloqueado] = useState(false)
  const [saliendo, setSaliendo] = useState(false)
  const v = useRef(null)

  useEffect(() => {
    if (fase === 'fin') return
    try { sessionStorage.setItem('keia_intro_vista', '1') } catch {}
  }, [])

  // Intentar reproducir con sonido; si el navegador no deja, pedir un toque
  useEffect(() => {
    if (fase !== 'video' || !v.current) return
    v.current.muted = false
    v.current.play().catch(() => setBloqueado(true))
  }, [fase])

  useEffect(() => {
    if (fase !== 'logo') return
    const t1 = setTimeout(() => setSaliendo(true), LOGO_MS)
    const t2 = setTimeout(() => setFase('fin'), LOGO_MS + 350)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [fase])

  if (fase === 'fin') return null

  function tocar() {
    if (bloqueado && v.current) { setBloqueado(false); v.current.muted = false; v.current.play().catch(() => setFase('logo')); return }
    setFase('fin') // saltar
  }

  return (
    <div className={`k-intro${saliendo ? ' saliendo' : ''}`} onClick={tocar}>
      <style>{css}</style>
      {fase === 'video' && (
        <video ref={v} src="/intro/intro.mp4" playsInline preload="auto" onEnded={() => setFase('logo')} onError={() => setFase('logo')} />
      )}
      {fase === 'logo' && <img src="/keia-logo-negativo.svg" alt="KEIA" className="k-logo" />}
      {fase === 'video' && bloqueado && <div className="k-toca">▶ Toca para empezar</div>}
    </div>
  )
}
