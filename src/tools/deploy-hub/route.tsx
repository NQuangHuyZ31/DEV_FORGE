import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderDeployHub = createLazyRenderer(() =>
  import('./DeployHubTool').then((m) => m.DeployHubTool),
)

export const deployHubRoute: ToolRouteModule = {
  metadata: {
    id: 'deploy-hub',
    path: '/deploy-hub',
    code: 'I-03',
    name: 'Deploy Hub',
    shortName: 'Deploy Hub',
    description: 'Monitor deployments, inspect build logs, trigger 1-click redeploys, and compare env vars across Vercel, Netlify, and Cloudflare Pages.',
    category: 'integrations',
    icon: 'RocketOutlined',
    tags: ['vercel', 'netlify', 'cloudflare', 'pages', 'deploy', 'logs', 'env', 'integrations'],
    badge: 'New',
    children: [
      { key: 'deployments', path: '/deploy-hub', label: 'Deployments & Logs' },
      { key: 'env', path: '/deploy-hub/env', label: 'Environment Variables' },
      { key: 'settings', path: '/deploy-hub/settings', label: 'Settings & Domains' },
      { key: 'connections', path: '/deploy-hub/connections', label: 'Provider Connections' },
    ],
  },
  render: () => renderDeployHub(),
}
