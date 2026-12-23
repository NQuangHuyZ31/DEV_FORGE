import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import { store } from '@/core/store/store'
import { bootRuntimeSentryFromStorage } from '@/core/services/telemetry/sentryRuntime'
import './index.css'
import '@/core/i18n'
import App from './App.tsx'

bootRuntimeSentryFromStorage()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
)
