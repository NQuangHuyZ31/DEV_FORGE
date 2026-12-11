import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderTimestamp = createLazyRenderer(() =>
  import('./TimestampTool').then((m) => m.TimestampTool),
)

export const timestampRoute: ToolRouteModule = {
  metadata: {
    id: 'timestamp',
    path: '/timestamp',
    code: 'F-04',
    name: 'Timestamp Converter',
    shortName: 'Timestamp',
    description: 'Convert Unix epochs (seconds / ms) to UTC, ISO 8601, and local human readable times.',
    category: 'data',
    icon: 'ClockCircleOutlined',
    tags: ['timestamp', 'unix', 'epoch', 'date', 'time', 'iso8601', 'utc'],
    badge: 'Core',
  },
  render: () => renderTimestamp(),
}
