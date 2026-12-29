import { describe, expect, it, vi } from 'vitest'
import { authHttp } from '@/core/services/auth/authApi'
import { apiClient } from '@/core/services/http/apiClient'
import { telemetryApi } from '../telemetryApi'

describe('telemetryApi', () => {
  it('posts to apiClient for guests and authHttp for authenticated users', async () => {
    const guestSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { success: true } })
    const authSpy = vi.spyOn(authHttp, 'post').mockResolvedValue({ data: { success: true } })

    await telemetryApi.trackToolUsage('json-formatter', '/json-formatter', false)
    expect(guestSpy).toHaveBeenCalledWith('/core/telemetry/track', {
      tool_id: 'json-formatter',
      path: '/json-formatter',
    })

    await telemetryApi.trackToolUsage('cloud-storage', '/cloud-storage', true)
    expect(authSpy).toHaveBeenCalledWith('/core/telemetry/track', {
      tool_id: 'cloud-storage',
      path: '/cloud-storage',
    })
  })
})
