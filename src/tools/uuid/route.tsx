import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderUuid = createLazyRenderer(() =>
  import('./UuidTool').then((m) => m.UuidTool),
)

export const uuidRoute: ToolRouteModule = {
  metadata: {
    id: 'uuid',
    path: '/uuid',
    code: 'F-03',
    name: 'UUID & ID Suite',
    shortName: 'UUID Suite',
    description: 'Generate UUID v1/v4/v7, ULID, NanoID, inspect timestamps, and derive v3/v5 namespace UUIDs.',
    category: 'generators',
    icon: 'KeyOutlined',
    tags: ['uuid', 'guid', 'v1', 'v4', 'v7', 'ulid', 'nanoid', 'namespace', 'validator', 'id'],
    badge: 'Core',
    children: [
      { key: 'generator', path: '/uuid', label: 'ID Generator' },
      { key: 'inspect', path: '/uuid/inspect', label: 'Validator & Inspector' },
      { key: 'namespace', path: '/uuid/namespace', label: 'Namespace v3 / v5' },
    ],
  },
  render: () => renderUuid(),
}
