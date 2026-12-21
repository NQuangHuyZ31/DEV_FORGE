import type { HttpMethod } from './http'

export interface ApiEndpointParam {
  key: string
  value: string
  description?: string
  required?: boolean
}

export interface ApiEndpoint {
  id: string
  name: string
  description: string
  path: string
  method: HttpMethod
  queryParams?: ApiEndpointParam[]
  headers?: { key: string; value: string; description?: string }[]
  bodyTemplate?: string
  sampleResponse?: string
}

export interface ApiIntegration {
  id: string
  name: string
  description: string
  baseUrl: string
  docUrl?: string
  corsSupported: boolean
  tags: string[]
  endpoints: ApiEndpoint[]
}

export type CloudStorageProvider = 'aws_s3' | 'cloudinary'

export type IntegrationProvider = 'github' | CloudStorageProvider

export interface IntegrationConnection {
  provider: IntegrationProvider
  connected: boolean
  account_username: string | null
  metadata: Record<string, unknown>
  updated_at?: string
}

export interface ConnectCredentialsPayload {
  credentials: Record<string, string>
  config: Record<string, string>
}

export interface PinnedIntegrationResource {
  id: number
  provider: IntegrationProvider
  resource_key: string
  label: string | null
  metadata: Record<string, unknown>
}

export interface IntegrationsStatusResponse {
  connections: IntegrationConnection[]
  pinned_resources: PinnedIntegrationResource[]
}
