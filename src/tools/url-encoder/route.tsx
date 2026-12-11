import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderUrlEncoder = createLazyRenderer(() =>
  import('./UrlEncoderTool').then((m) => m.UrlEncoderTool),
)

export const urlEncoderRoute: ToolRouteModule = {
  metadata: {
    id: 'url-encoder',
    path: '/url-encoder',
    code: 'F-05',
    name: 'URL Encoder / Decoder',
    shortName: 'URL Tool',
    description: 'Safe URI & URIComponent percent-encoding and decoding with Unicode support.',
    category: 'data',
    icon: 'LinkOutlined',
    tags: ['url', 'uri', 'encode', 'decode', 'component', 'percent'],
    badge: 'Core',
  },
  render: () => renderUrlEncoder(),
}
