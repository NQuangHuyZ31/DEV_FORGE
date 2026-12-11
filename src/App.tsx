import { AppLayout } from '@/components/layout/AppLayout'
import { toolsRegistry } from '@/tools/registry'
import { renderToolContent } from '@/tools/tool-renderer'

function App() {
  return <AppLayout tools={toolsRegistry} renderTool={renderToolContent} />
}

export default App
