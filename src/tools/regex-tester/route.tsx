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
    description: 'Real-time regular expression tester, match highlighting, groups capture, substitution, and cheat sheet.',
    category: 'data',
    icon: 'SearchOutlined',
    tags: ['regex', 'regexp', 'regular expression', 'pattern', 'test', 'replace', 'match'],
    badge: 'Pro',
  },
  render: () => renderRegexTester(),
}
