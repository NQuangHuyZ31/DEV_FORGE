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
    name: 'URL & Query Suite',
    shortName: 'URL Tool',
    description: 'Encode/decode URLs, parse & edit query parameters, and build UTM links with QR codes.',
    category: 'data',
    icon: 'LinkOutlined',
    tags: ['url', 'uri', 'encode', 'decode', 'component', 'percent', 'query', 'parser', 'utm', 'qr'],
    badge: 'Core',
    children: [
      { key: 'encoder', path: '/url-encoder', label: 'Encoder / Decoder' },
      { key: 'parser', path: '/url-encoder/parser', label: 'URL Parser & Query' },
      { key: 'utm', path: '/url-encoder/utm', label: 'UTM & QR Builder' },
      { key: 'qr', path: '/url-encoder/qr', label: 'QR Code Generator' },
    ],
  },
  render: () => renderUrlEncoder(),
}
