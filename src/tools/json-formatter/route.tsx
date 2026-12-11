import type { ToolRouteModule } from '@/core/types/tools'
import { createLazyRenderer } from '@/core/utils/lazyTool'

const renderJsonFormatter = createLazyRenderer(() =>
  import('./JsonFormatterTool').then((m) => m.JsonFormatterTool),
)

export const jsonFormatterRoute: ToolRouteModule = {
  metadata: {
    id: 'json-formatter',
    path: '/json-formatter',
    code: 'F-01',
    name: 'JSON Formatter / Validator',
    shortName: 'JSON Formatter',
    description: 'Validate syntax, format with custom indentation, and inspect JSON payloads.',
    category: 'data',
    icon: 'CodeOutlined',
    tags: ['json', 'format', 'validator', 'beautify', 'minify', 'lint', 'yaml', 'xml', 'csv', 'jsonpath', 'schema', 'diff'],
    badge: 'Core',
    children: [
      { key: 'format', path: '/json-formatter', label: 'Format & Tree' },
      { key: 'query', path: '/json-formatter/query', label: 'JSONPath Query' },
      { key: 'convert', path: '/json-formatter/convert', label: 'Convert & Codegen' },
      { key: 'schema', path: '/json-formatter/schema', label: 'Schema Validator' },
      { key: 'diff', path: '/json-formatter/diff', label: 'Compare / Diff' },
    ],
  },
  render: () => renderJsonFormatter(),
}
