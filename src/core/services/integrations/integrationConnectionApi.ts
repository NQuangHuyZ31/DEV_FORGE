import { authHttp } from '@/core/services/auth/authApi'
import type { ApiEnvelope } from '@/core/services/http/apiClient'
import type {
  ConnectCredentialsPayload,
  IntegrationConnection,
  IntegrationProvider,
  IntegrationsStatusResponse,
} from '@/core/types/integration'

export const integrationConnectionApi = {
  async getStatus(provider?: IntegrationProvider, signal?: AbortSignal): Promise<IntegrationsStatusResponse> {
    const res = await authHttp.get<ApiEnvelope<IntegrationsStatusResponse>>('/integrations/integration/status', {
      params: provider ? { provider } : undefined,
      signal,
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
}
