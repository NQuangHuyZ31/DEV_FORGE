import { authHttp } from '@/core/services/auth/authApi'
import type { ApiEnvelope } from '@/core/services/http/apiClient'
import { integrationConnectionApi } from '@/core/services/integrations/integrationConnectionApi'
import type {
  IntegrationProvider,
  PinnedIntegrationResource,
} from '../types/integration'

export const integrationsApi = {
  getStatus: integrationConnectionApi.getStatus,
  connect: integrationConnectionApi.connect,
  disconnect: integrationConnectionApi.disconnect,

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
