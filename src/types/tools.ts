import type React from 'react'
import type { HttpRequest } from './http'

export type ToolId =
  | 'json-formatter'
  | 'base64'
  | 'uuid'
  | 'timestamp'
  | 'url-encoder'
  | 'regex-tester'
  | 'api-client'
  | 'api-explorer'

export type ToolCategory = 'data' | 'api'

export interface ToolMetadata {
  id: ToolId
  code: string
  name: string
  shortName: string
  description: string
  category: ToolCategory
  icon: string
  badge?: string
  tags: string[]
}

export interface ToolRenderContext {
  pendingApiRequest?: HttpRequest
  onSelectTool: (id: ToolId) => void
  onLoadIntoClient: (req: HttpRequest) => void
}

export type ToolRenderer = (toolId: ToolId, context: ToolRenderContext) => React.ReactNode
