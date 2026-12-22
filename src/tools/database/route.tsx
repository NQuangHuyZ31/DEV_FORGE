import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderDatabaseTool = createLazyRenderer(() =>
  import('./DatabaseTool').then((m) => m.DatabaseTool),
)

export const databaseRoute: ToolRouteModule = {
  metadata: {
    id: 'database',
    path: '/database',
    code: 'F-18',
    name: 'Database Studio',
    shortName: 'Database',
    description: 'Safely connect to remote MySQL/PostgreSQL databases, inspect tables/columns, and run read-only SQL queries.',
    category: 'workspace',
    icon: 'DatabaseOutlined',
    requiresAuth: true,
    tags: ['database', 'sql', 'mysql', 'postgresql', 'pgsql', 'query', 'schema', 'tables', 'connection'],
    badge: 'New',
    children: [
      { key: 'workbench', path: '/database', label: 'SQL Workbench' },
      { key: 'connections', path: '/database/connections', label: 'Connections' },
    ],
  },
  render: () => renderDatabaseTool(),
}
