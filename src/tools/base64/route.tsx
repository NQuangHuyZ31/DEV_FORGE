import type { ToolRouteModule } from '@/core/types/tools'
import { Base64Tool } from './Base64Tool'

export const base64Route: ToolRouteModule = {
  metadata: {
    id: 'base64',
    path: '/base64',
    code: 'F-02',
    name: 'Base64 Encoder / Decoder',
    shortName: 'Base64 Tool',
    description: 'UTF-8 safe Base64 conversion supporting Vietnamese accents and emoji characters.',
    category: 'data',
    icon: 'SwapOutlined',
    tags: ['base64', 'encode', 'decode', 'utf8', 'string', 'text'],
    badge: 'Core',
  },
  render: () => <Base64Tool />,
}
