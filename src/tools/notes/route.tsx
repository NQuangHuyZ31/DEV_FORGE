import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderNotes = createLazyRenderer(() =>
  import('./NotesTool').then((m) => m.NotesTool),
)

export const notesRoute: ToolRouteModule = {
  metadata: {
    id: 'notes',
    path: '/notes',
    code: 'F-16',
    name: 'Developer Notes & Folders',
    shortName: 'Notes',
    description: 'Create folders and save Markdown notes, code snippets, and checklists with cloud sync.',
    category: 'workspace',
    icon: 'FileTextOutlined',
    tags: ['notes', 'markdown', 'folders', 'snippets', 'docs', 'checklist'],
    badge: 'Pro',
  },
  render: () => renderNotes(),
}
