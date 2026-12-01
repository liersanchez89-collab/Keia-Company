import { Component } from 'react'

// Si algo de la app falla al pintarse, en vez de quedarse la pantalla en blanco
// sale este aviso con un botón para recargar.
export default class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null } }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error, info) { console.error('💥 Error en la app', error, info?.componentStack) }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter, Arial, sans-serif', background: '#F7F6F4', padding: 24 }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #E5E2DD', borderRadius: 16, padding: 28, maxWidth: 420, textAlign: 'center' }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>⚠️</div>
          <div style={{ fontWeight: 800, fontSize: 16, color: '#171717', marginBottom: 6 }}>Algo ha fallado</div>
          <div style={{ fontSize: 12, color: '#6B665F', marginBottom: 16 }}>No se ha perdido nada de lo guardado. Recarga la página para seguir.</div>
          <button onClick={() => window.location.reload()} style={{ background: '#171717', color: '#FFF', border: 'none', borderRadius: 8, padding: '9px 20px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>🔄 Recargar</button>
          <div style={{ fontSize: 10, color: '#A19B93', marginTop: 14, wordBreak: 'break-word' }}>{String(this.state.error?.message || this.state.error)}</div>
        </div>
      </div>
    )
  }
}
