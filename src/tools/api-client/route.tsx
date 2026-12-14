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
    description: 'In-browser HTTP client with Postman-like collections & folders, cURL import, history, and environments.',
    category: 'api',
    icon: 'SendOutlined',
    tags: ['api', 'http', 'rest', 'client', 'postman', 'collections', 'folders', 'curl', 'env'],
    badge: 'HTTP',
    children: [
      { key: 'workbench', path: '/api-client', label: 'Request Workbench' },
      { key: 'collections', path: '/api-client/collections', label: 'Collections & Folders' },
      { key: 'history', path: '/api-client/history', label: 'History' },
      { key: 'environments', path: '/api-client/environments', label: 'Environments' },
    ],
  },
  render: (context) =>
    renderApiClient({
      initialRequest: context.pendingApiRequest,
      onSwitchToExplorer: () => context.onSelectTool('api-explorer'),
    }),
}
