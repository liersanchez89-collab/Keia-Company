import { useEffect, useState } from 'react'

// 🌸 Modo rosa temporal: toda la app se tiñe de rosa durante 24 horas y luego vuelve sola a la normalidad.
// Para quitarlo antes, cambia ROSA_HASTA a una fecha pasada (o quita <Rosa /> de main.jsx).
export const ROSA_HASTA = new Date('2026-12-10T09:30:00+01:00').getTime()

const css = `
.k-rosa{position:fixed;inset:0;pointer-events:none;z-index:2147483000;background:#FF9CC8;mix-blend-mode:multiply}
html.k-rosa-on body{background:#FFE3EF}
`

export default function Rosa() {
  const [activo, setActivo] = useState(() => Date.now() < ROSA_HASTA)

  useEffect(() => {
    if (!activo) return
    document.documentElement.classList.add('k-rosa-on')
    const meta = document.querySelector('meta[name="theme-color"]')
    const antes = meta?.getAttribute('content')
    if (meta) meta.setAttribute('content', '#FF9CC8')
    const t = setTimeout(() => setActivo(false), Math.max(0, ROSA_HASTA - Date.now()))
    return () => {
      clearTimeout(t)
      document.documentElement.classList.remove('k-rosa-on')
      if (meta && antes) meta.setAttribute('content', antes)
    }
  }, [activo])

  if (!activo) return null
  return (<><style>{css}</style><div className="k-rosa" aria-hidden="true" /></>)
}
