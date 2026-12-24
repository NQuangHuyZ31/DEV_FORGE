export type HmacPreset = 'none' | 'github' | 'stripe' | 'shopify' | 'custom'

export interface WebhookEndpointItem {
  id: number
  name: string
  token: string
  url: string
  response_status: number
  response_content_type: string
  response_body: string
  is_active: boolean
  requests_count: number
  created_at: string | null
}

export interface WebhookRequestItem {
  id: number
  endpoint_id: number
  method: string
  ip_address: string | null
  headers: Record<string, string>
  query_params: Record<string, string>
  body: string
  content_type: string | null
  size_bytes: number
  received_at: string | null
}

export interface ReplayResult {
  status: number
  latency_ms: number
  body: string
}

export interface MockResponsePayload {
  endpoint_id: number
  name?: string
  response_status: number
  response_content_type: string
  response_body: string
  is_active: boolean
}
