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
    name: 'Timestamp & Timezone Suite',
    shortName: 'Timestamp',
    description: 'Convert Unix epochs, compare world timezones, and calculate date differences.',
    category: 'generators',
    icon: 'ClockCircleOutlined',
    tags: ['timestamp', 'unix', 'epoch', 'date', 'time', 'iso8601', 'utc', 'timezone', 'diff'],
    badge: 'Core',
    children: [
      { key: 'converter', path: '/timestamp', label: 'Epoch Converter' },
      { key: 'timezones', path: '/timestamp/timezones', label: 'World Timezones' },
      { key: 'calculator', path: '/timestamp/calculator', label: 'Date Calculator' },
    ],
  },
  render: () => renderTimestamp(),
}
