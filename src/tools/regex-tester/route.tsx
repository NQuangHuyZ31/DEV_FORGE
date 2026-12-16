import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderRegexTester = createLazyRenderer(() =>
  import('./RegexTesterTool').then((m) => m.RegexTesterTool),
)

export const regexTesterRoute: ToolRouteModule = {
  metadata: {
    id: 'regex-tester',
    path: '/regex-tester',
    code: 'F-15',
    name: 'Regex Tester & Builder',
    shortName: 'Regex Tester',
    description: 'Real-time regular expression tester, match highlighting, groups capture, explain, codegen, and presets.',
    category: 'generators',
    icon: 'SearchOutlined',
    tags: ['regex', 'regexp', 'regular expression', 'pattern', 'test', 'replace', 'explain', 'codegen'],
    badge: 'Pro',
    children: [
      { key: 'tester', path: '/regex-tester', label: 'Tester & Replace' },
      { key: 'explain', path: '/regex-tester/explain', label: 'Explain & Codegen' },
      { key: 'presets', path: '/regex-tester/presets', label: 'Presets & Builder' },
    ],
  },
  render: () => renderRegexTester(),
}
