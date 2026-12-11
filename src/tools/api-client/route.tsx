import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderApiClient = createLazyRenderer(() =>
  import('./ApiClientTool').then((m) => m.ApiClientTool),
)

export const apiClientRoute: ToolRouteModule = {
  metadata: {
    id: 'api-client',
    path: '/api-client',
    code: 'F-09',
    name: 'REST API Client',
    shortName: 'API Client',
    description: 'Modern in-browser HTTP client supporting GET, POST, PUT, PATCH, DELETE, headers, and auth.',
    category: 'api',
    icon: 'SendOutlined',
    tags: ['api', 'http', 'rest', 'client', 'fetch', 'postman', 'headers', 'params'],
    badge: 'HTTP',
  },
  render: (context) =>
    renderApiClient({
      initialRequest: context.pendingApiRequest,
      onSwitchToExplorer: () => context.onSelectTool('api-explorer'),
    }),
}
