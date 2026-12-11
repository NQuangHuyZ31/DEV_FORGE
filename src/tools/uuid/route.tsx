import type { ToolRouteModule } from '@/core/types/tools'
import { UuidTool } from './UuidTool'

export const uuidRoute: ToolRouteModule = {
  metadata: {
    id: 'uuid',
    path: '/uuid',
    code: 'F-03',
    name: 'UUID v4 Generator',
    shortName: 'UUID Generator',
    description: 'Generate cryptographically random UUID v4 identifiers in batch or single.',
    category: 'data',
    icon: 'KeyOutlined',
    tags: ['uuid', 'guid', 'v4', 'random', 'generator', 'id'],
    badge: 'Core',
  },
  render: () => <UuidTool />,
}
