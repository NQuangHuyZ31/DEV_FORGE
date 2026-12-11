import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderApiExplorer = createLazyRenderer(() =>
  import('./ApiExplorerTool').then((m) => m.ApiExplorerTool),
)

export const apiExplorerRoute: ToolRouteModule = {
  metadata: {
    id: 'api-explorer',
    path: '/api-explorer',
    code: 'F-10',
    name: 'Predefined APIs Explorer',
    shortName: 'API Explorer',
    description: 'Test pre-configured, CORS-enabled endpoints (JSONPlaceholder, DummyJSON) with one click.',
    category: 'api',
    icon: 'ApartmentOutlined',
    tags: ['predefined', 'mock', 'jsonplaceholder', 'endpoints', 'cors', 'templates'],
    badge: 'Presets',
  },
  render: (context) =>
    renderApiExplorer({
      onLoadIntoClient: context.onLoadIntoClient,
    }),
}
