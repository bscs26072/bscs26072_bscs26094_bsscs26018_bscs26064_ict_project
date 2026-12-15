import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import { App } from './App'
import { AppStateProvider } from './components/AppStateProvider'
import { ToastProvider } from './components/ToastProvider'

const root = document.getElementById('root')
if (!root) throw new Error('The page is missing its #root element')

createRoot(root).render(
  <StrictMode>
    <AppStateProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </AppStateProvider>
  </StrictMode>,
)

/* the service worker makes the app installable and lets it open offline */
if ('serviceWorker' in navigator) {
  registerSW({ immediate: true })
}
