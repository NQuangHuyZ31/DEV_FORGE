import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { store } from '@/core/store/store'
import './index.css'
import '@/core/i18n'
import App from './App.tsx'

const loadWebFonts = () => {
  if (document.querySelector('link[data-devforge-fonts]')) return
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap'
  link.setAttribute('data-devforge-fonts', '1')
  document.head.appendChild(link)
}

if (typeof window !== 'undefined') {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(loadWebFonts, { timeout: 1500 })
  } else {
    globalThis.setTimeout(loadWebFonts, 300)
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
)
