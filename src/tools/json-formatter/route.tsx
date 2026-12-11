import type { ToolRouteModule } from '@/types/tools'
import { JsonFormatterTool } from './JsonFormatterTool'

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
    tags: ['json', 'format', 'validator', 'beautify', 'minify', 'lint'],
    badge: 'Core',
  },
  render: () => <JsonFormatterTool />,
}
