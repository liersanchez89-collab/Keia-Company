import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import AuthGate from './Login.jsx'
import ErrorBoundary from './ErrorBoundary.jsx'
import Intro from './Intro.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <AuthGate>
        <Intro />
        <App />
      </AuthGate>
    </ErrorBoundary>
  </StrictMode>,
)

// Service worker para las notificaciones (recordatorio de horas)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
}
