import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '@/core/context/AuthContext'
import { AppLayout } from '@/core/components/layout/AppLayout'
import { toolsRegistry } from '@/tools/registry'
import { buildToolRoutes } from '@/tools/routes'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppLayout tools={toolsRegistry} buildRoutes={buildToolRoutes} />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
