import { authHttp } from '@/core/services/auth/authApi'
import type { ApiEnvelope } from '@/core/services/http/apiClient'
import type { CloudConnection, CloudStorageProvider, ConnectCloudPayload } from '../types'

export const cloudConnectionsApi = {
  async listConnections(): Promise<CloudConnection[]> {
    const res = await authHttp.get<ApiEnvelope<{ connections: CloudConnection[] }>>('/integrations/integration/status')
    return res.data.data.connections
  },

  async connect(provider: CloudStorageProvider, payload: ConnectCloudPayload): Promise<CloudConnection> {
    const res = await authHttp.post<ApiEnvelope<CloudConnection>>('/integrations/integration/connect', {
      provider,
      ...payload,
    })
    return res.data.data
  },

  async disconnect(provider: CloudStorageProvider): Promise<void> {
    await authHttp.post('/integrations/integration/disconnect', { provider })
  },
}
