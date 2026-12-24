import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderWebhookStudioTool = createLazyRenderer(() =>
  import('./WebhookStudioTool').then((m) => m.WebhookStudioTool),
)

export const webhookStudioRoute: ToolRouteModule = {
  metadata: {
    id: 'webhook-studio',
    path: '/webhook-studio',
    code: 'F-19',
    name: 'Webhook Studio',
    shortName: 'Webhook',
    description: 'Capture and inspect incoming webhooks in real time, configure mock responses, replay requests, and test HMAC-SHA256 signatures.',
    category: 'api',
    icon: 'ApartmentOutlined',
    tags: ['webhook', 'inspector', 'hmac', 'signature', 'stripe', 'github', 'mock', 'replay'],
    badge: 'New',
    children: [
      { key: 'inspector', path: '/webhook-studio', label: 'Inspector' },
      { key: 'sender', path: '/webhook-studio/sender', label: 'Sender & HMAC' },
    ],
  },
  render: () => renderWebhookStudioTool(),
}
