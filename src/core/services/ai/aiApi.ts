import { authHttp } from '@/core/services/auth/authApi'
import type { ApiEnvelope } from '@/core/services/http/apiClient'
import type {
  AiCompletionResult,
  AiConnectionItem,
  AiProviderCatalogItem,
  AiTaskRole,
  SaveAiConnectionPayload,
} from '@/core/types/ai'
import { postAiStream, type AiStreamHandlers } from './aiStream'

export type { AiStreamHandlers }

export const AI_CONNECTIONS_UPDATED_EVENT = 'devforge:ai-connections-updated'

const AI_COMPLETE_TIMEOUT_MS = 60_000
const AI_TEST_TIMEOUT_MS = 30_000

export function notifyAiConnectionsUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AI_CONNECTIONS_UPDATED_EVENT))
  }
}

export const aiApi = {
  async listProviders(): Promise<AiProviderCatalogItem[]> {
    const r = await authHttp.get<ApiEnvelope<AiProviderCatalogItem[]>>('/ai/ai/providers')
    return r.data.data
  },
  async fetchModels(provider: string, apiKey?: string, connectionId?: number, baseUrl?: string): Promise<string[]> {
    const r = await authHttp.post<ApiEnvelope<string[]>>(
      '/ai/ai/fetch-models',
      {
        provider,
        api_key: apiKey || undefined,
        connection_id: connectionId || undefined,
        base_url: baseUrl || undefined,
      },
      { timeout: AI_TEST_TIMEOUT_MS },
    )
    return r.data.data
  },
  async listConnections(): Promise<AiConnectionItem[]> {
    const r = await authHttp.get<ApiEnvelope<AiConnectionItem[]>>('/ai/ai/list')
    return r.data.data
  },
  async saveConnection(payload: SaveAiConnectionPayload): Promise<AiConnectionItem> {
    const r = await authHttp.post<ApiEnvelope<AiConnectionItem>>('/ai/ai/save', payload)
    notifyAiConnectionsUpdated()
    return r.data.data
  },
  async testConnection(id: number): Promise<{ ok: boolean; latency_ms: number; model: string }> {
    const r = await authHttp.post<ApiEnvelope<{ ok: boolean; latency_ms: number; model: string }>>(
      '/ai/ai/test',
      { id },
      { timeout: AI_TEST_TIMEOUT_MS },
    )
    return r.data.data
  },
  async testInline(payload: {
    provider: string
    api_key?: string
    connection_id?: number
    base_url?: string | null
    model: string
  }): Promise<{ ok: boolean; latency_ms: number; model: string }> {
    const r = await authHttp.post<ApiEnvelope<{ ok: boolean; latency_ms: number; model: string }>>(
      '/ai/ai/test-inline',
      payload,
      { timeout: AI_TEST_TIMEOUT_MS },
    )
    return r.data.data
  },
  async toggleActive(id: number, isActive: boolean): Promise<AiConnectionItem> {
    const r = await authHttp.post<ApiEnvelope<AiConnectionItem>>('/ai/ai/toggle', { id, is_active: isActive })
    notifyAiConnectionsUpdated()
    return r.data.data
  },
  async setDefault(id: number): Promise<AiConnectionItem> {
    const r = await authHttp.post<ApiEnvelope<AiConnectionItem>>('/ai/ai/set-default', { id })
    notifyAiConnectionsUpdated()
    return r.data.data
  },
  async deleteConnection(id: number): Promise<void> {
    await authHttp.post('/ai/ai/delete', { id })
    notifyAiConnectionsUpdated()
  },
  async complete(
    prompt: string,
    systemPrompt?: string,
    connectionId?: number,
    taskRole?: AiTaskRole,
  ): Promise<AiCompletionResult> {
    const r = await authHttp.post<ApiEnvelope<AiCompletionResult>>(
      '/ai/ai/complete',
      {
        prompt,
        system_prompt: systemPrompt || undefined,
        connection_id: connectionId || undefined,
        task_role: taskRole || undefined,
      },
      { timeout: AI_COMPLETE_TIMEOUT_MS },
    )
    return r.data.data
  },
  async streamComplete(
    prompt: string,
    systemPrompt: string | undefined,
    connectionId: number | undefined,
    handlers: AiStreamHandlers,
    signal?: AbortSignal,
    taskRole?: AiTaskRole,
  ): Promise<void> {
    await postAiStream(
      {
        prompt,
        system_prompt: systemPrompt || undefined,
        connection_id: connectionId || undefined,
        task_role: taskRole || undefined,
      },
      handlers,
      signal,
    )
  },
}
