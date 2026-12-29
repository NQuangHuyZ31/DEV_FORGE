import { authHttp } from '@/core/services/auth/authApi'
import { apiClient } from '@/core/services/http/apiClient'

export const telemetryApi = {
  async trackToolUsage(toolId: string, path: string, authenticated: boolean): Promise<void> {
    const client = authenticated ? authHttp : apiClient
    await client.post('/core/telemetry/track', { tool_id: toolId, path })
  },
}
