import { authHttp } from '@/core/services/auth/authApi'
import type {
  ConnectCredentialsPayload,
  IntegrationConnection,
  IntegrationProvider,
  IntegrationsStatusResponse,
  PinnedIntegrationResource,
} from '../types/integration'

interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
}

export const integrationsApi = {
  async getStatus(provider?: IntegrationProvider): Promise<IntegrationsStatusResponse> {
    const res = await authHttp.get<ApiEnvelope<IntegrationsStatusResponse>>('/integrations/integration/status', {
      params: provider ? { provider } : undefined,
    })
    return res.data.data
  },

  async connect(
    provider: IntegrationProvider,
    payload: string | ConnectCredentialsPayload,
  ): Promise<IntegrationConnection> {
    const body = typeof payload === 'string'
      ? { provider, token: payload }
      : { provider, ...payload }
    const res = await authHttp.post<ApiEnvelope<IntegrationConnection>>('/integrations/integration/connect', body)
    return res.data.data
  },

  async disconnect(provider: IntegrationProvider): Promise<void> {
    await authHttp.post('/integrations/integration/disconnect', { provider })
  },

  async pinResource(
    provider: IntegrationProvider,
    resourceKey: string,
    label?: string,
  ): Promise<PinnedIntegrationResource> {
    const res = await authHttp.post<ApiEnvelope<PinnedIntegrationResource>>('/integrations/integration/pin', {
      provider,
      resource_key: resourceKey,
      label,
    })
    return res.data.data
  },

  async unpinResource(id: number): Promise<void> {
    await authHttp.post('/integrations/integration/unpin', { id })
  },
}
