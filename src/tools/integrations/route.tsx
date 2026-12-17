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
    name: 'Integrations & GitHub Cockpit',
    shortName: 'Integrations',
    description: 'Connect GitHub repositories to inspect branches, commits, diffs, pull requests, and CI workflow runs.',
    category: 'integrations',
    icon: 'GithubOutlined',
    tags: ['github', 'git', 'commits', 'branches', 'pull-requests', 'actions', 'integrations'],
    badge: 'New',
    children: [
      { key: 'branches', path: '/integrations', label: 'GitHub: Branches & Commits' },
      { key: 'pulls', path: '/integrations/pulls', label: 'GitHub: PRs & Actions' },
      { key: 'connections', path: '/integrations/connections', label: 'Connections & Repos' },
    ],
  },
  render: () => renderIntegrations(),
}
