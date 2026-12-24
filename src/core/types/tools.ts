import type React from 'react'
import type { RouteObject } from 'react-router-dom'
import type { HttpRequest } from './http'

export type ToolId =
  | 'json-formatter'
  | 'base64'
  | 'uuid'
  | 'timestamp'
  | 'url-encoder'
  | 'regex-tester'
  | 'api-client'
  | 'docker-infra'
  | 'devops-cli'
  | 'notes'
  | 'image-studio'
  | 'video-studio'
  | 'database'
  | 'integrations'
  | 'cloud-storage'
  | 'deploy-hub'
  | 'ops-hub'
  | 'webhook-studio'
  | 'ai-hub'

export type ToolCategory = 'data' | 'generators' | 'api' | 'devops' | 'integrations' | 'workspace'

export interface ToolSubMenuItem {
  key: string
  path: string
  label: string
  requiresAuth?: boolean
}

export interface ToolMetadata {
  id: ToolId
  path: string
  code: string
  name: string
  shortName: string
  description: string
  category: ToolCategory
  icon: string
  badge?: string
  tags: string[]
  requiresAuth?: boolean
  children?: ToolSubMenuItem[]
}

export interface ToolRenderContext {
  pendingApiRequest?: HttpRequest
  onSelectTool: (id: ToolId) => void
  onLoadIntoClient: (req: HttpRequest) => void
}

export interface ToolRouteModule {
  metadata: ToolMetadata
  render: (context: ToolRenderContext) => React.ReactNode
}

export type ToolRoutesBuilder = (context: ToolRenderContext) => RouteObject[]
