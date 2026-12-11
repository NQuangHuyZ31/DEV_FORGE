import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderBase64 = createLazyRenderer(() =>
  import('./Base64Tool').then((m) => m.Base64Tool),
)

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
    tags: ['base64', 'encode', 'decode', 'utf8', 'string', 'text', 'jwt', 'basic-auth', 'hex'],
    badge: 'Core',
    children: [
      { key: 'text', path: '/base64', label: 'Text / String' },
      { key: 'file', path: '/base64/file', label: 'File & Image' },
      { key: 'hex', path: '/base64/hex', label: 'Hex Bytes' },
      { key: 'token', path: '/base64/token', label: 'JWT & Basic Auth' },
    ],
  },
  render: () => renderBase64(),
}
