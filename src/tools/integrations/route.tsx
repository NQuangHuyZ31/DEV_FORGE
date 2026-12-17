import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderIntegrations = createLazyRenderer(() =>
  import('./IntegrationsTool').then((m) => m.IntegrationsTool),
)

export const integrationsRoute: ToolRouteModule = {
  metadata: {
    id: 'integrations',
    path: '/integrations',
    code: 'I-01',
    name: 'GitHub Cockpit',
    shortName: 'GitHub',
    description: 'Connect your GitHub account to inspect repositories, branches, commits, diffs, pull requests, and CI workflow runs.',
    category: 'integrations',
    icon: 'GithubOutlined',
    tags: ['github', 'git', 'commits', 'branches', 'pull-requests', 'actions', 'integrations'],
    badge: 'New',
    children: [
      { key: 'branches', path: '/integrations', label: 'Branches & Commits' },
      { key: 'pulls', path: '/integrations/pulls', label: 'Pull Requests & Actions' },
      { key: 'connections', path: '/integrations/connections', label: 'GitHub Connection' },
    ],
  },
  render: () => renderIntegrations(),
}
