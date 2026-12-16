import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderDevOpsCli = createLazyRenderer(() =>
  import('./DevOpsCliTool').then((m) => m.DevOpsCliTool),
)

export const devopsCliRoute: ToolRouteModule = {
  metadata: {
    id: 'devops-cli',
    path: '/devops-cli',
    code: 'D-02',
    name: 'Linux, Cron & SSH Suite',
    shortName: 'Linux & Cron',
    description: 'Cron expression parser, Linux chmod calculator & command explainer, and browser SSH keypair generator.',
    category: 'devops',
    icon: 'SafetyCertificateOutlined',
    tags: ['cron', 'crontab', 'linux', 'chmod', 'ssh', 'keygen', 'pem', 'devops', 'cli'],
    badge: 'New',
    children: [
      { key: 'cron', path: '/devops-cli', label: 'Cron & Crontab' },
      { key: 'chmod', path: '/devops-cli/chmod', label: 'Linux chmod & CLI' },
      { key: 'ssh', path: '/devops-cli/ssh', label: 'SSH Key & Config' },
    ],
  },
  render: () => renderDevOpsCli(),
}
