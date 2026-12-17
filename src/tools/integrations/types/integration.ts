export type IntegrationProvider = 'github'

export interface IntegrationConnection {
  provider: IntegrationProvider
  connected: boolean
  account_username: string | null
  metadata: Record<string, unknown>
  updated_at?: string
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
