import type { ToolRenderer } from '@/types/tools'
import { JsonFormatterTool } from '@/tools/json-formatter/JsonFormatterTool'
import { Base64Tool } from '@/tools/base64/Base64Tool'
import { UuidTool } from '@/tools/uuid/UuidTool'
import { TimestampTool } from '@/tools/timestamp/TimestampTool'
import { UrlEncoderTool } from '@/tools/url-encoder/UrlEncoderTool'
import { RegexTesterTool } from '@/tools/regex-tester/RegexTesterTool'
import { ApiClientTool } from '@/tools/api-client/ApiClientTool'
import { ApiExplorerTool } from '@/tools/api-explorer/ApiExplorerTool'

export const renderToolContent: ToolRenderer = (toolId, context) => {
  switch (toolId) {
    case 'json-formatter':
      return <JsonFormatterTool />
    case 'base64':
      return <Base64Tool />
    case 'uuid':
      return <UuidTool />
    case 'timestamp':
      return <TimestampTool />
    case 'url-encoder':
      return <UrlEncoderTool />
    case 'regex-tester':
      return <RegexTesterTool />
    case 'api-client':
      return (
        <ApiClientTool
          initialRequest={context.pendingApiRequest}
          onSwitchToExplorer={() => context.onSelectTool('api-explorer')}
        />
      )
    case 'api-explorer':
      return <ApiExplorerTool onLoadIntoClient={context.onLoadIntoClient} />
    default:
      return <JsonFormatterTool />
  }
}
