export type AiProviderKey = 'gemini' | 'openai' | 'anthropic' | 'groq' | 'openrouter' | 'custom'

export interface AiProviderCatalogItem {
  provider: AiProviderKey
  label: string
  default_model: string
  models: string[]
  requires_base_url: boolean
}

export interface AiConnectionItem {
  id: number
  provider: AiProviderKey
  label: string
  masked_key: string
  base_url: string | null
  model: string
  is_default: boolean
  is_active: boolean
  last_tested_at: string | null
}

export interface SaveAiConnectionPayload {
  id?: number
  provider: AiProviderKey
  label: string
  api_key?: string
  base_url?: string | null
  model: string
  is_default: boolean
  is_active: boolean
}

export interface AiCompletionResult {
  content: string
  model: string
  latency_ms: number
  provider: string
}
