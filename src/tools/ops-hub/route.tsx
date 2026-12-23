import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderOpsHub = createLazyRenderer(() =>
  import('./OpsHubTool').then((m) => m.OpsHubTool),
)

export const opsHubRoute: ToolRouteModule = {
  metadata: {
    id: 'ops-hub',
    path: '/ops-hub',
    code: 'I-04',
    name: 'Ops Monitor & Alerts',
    shortName: 'Monitor & Alerts',
    description: 'Track website uptime & SSL expiry, triage Sentry errors, and dispatch Slack/Discord/Telegram alerts.',
    category: 'integrations',
    icon: 'BellOutlined',
    tags: ['sentry', 'uptime', 'ssl', 'webhook', 'slack', 'discord', 'telegram'],
    badge: 'New',
    requiresAuth: true,
    children: [
      { key: 'uptime', path: '/ops-hub', label: 'Uptime & SSL' },
      { key: 'sentry', path: '/ops-hub/sentry', label: 'Sentry Errors' },
      { key: 'webhooks', path: '/ops-hub/webhooks', label: 'Webhook Alerts' },
    ],
  },
  render: () => renderOpsHub(),
}
