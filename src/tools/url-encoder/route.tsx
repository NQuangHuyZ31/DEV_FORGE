import type { ToolRouteModule } from '@/core/types/tools'
import { UrlEncoderTool } from './UrlEncoderTool'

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
  render: () => <UrlEncoderTool />,
}
