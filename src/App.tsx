import { BrowserRouter } from 'react-router-dom'
import { AppLayout } from '@/core/components/layout/AppLayout'
import { toolsRegistry } from '@/tools/registry'
import { buildToolRoutes } from '@/tools/routes'

function App() {
  return (
    <BrowserRouter>
      <AppLayout tools={toolsRegistry} buildRoutes={buildToolRoutes} />
    </BrowserRouter>
  )
}

export default App
