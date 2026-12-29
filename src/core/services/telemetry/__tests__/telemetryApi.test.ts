import { beforeEach, describe, expect, it, vi } from 'vitest'
import { authHttp } from '@/core/services/auth/authApi'
import { apiClient } from '@/core/services/http/apiClient'
import { telemetryApi } from '../telemetryApi'

describe('telemetryApi', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('buffers generic events and flushes them in a single batch call', async () => {
    const guestSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { success: true } })
    const authSpy = vi.spyOn(authHttp, 'post').mockResolvedValue({ data: { success: true } })

    telemetryApi.trackEvent({ event_name: 'tool.opened', tool_id: 'json-formatter', path: '/json-formatter' }, false)
    telemetryApi.trackEvent({ event_name: 'search.performed', target: 'home', properties: { q: 'jwt' } }, false)
    await telemetryApi.flush()

    expect(guestSpy).toHaveBeenCalledTimes(1)
    expect(guestSpy).toHaveBeenCalledWith('/core/telemetry/batch', {
      events: [
        { event_name: 'tool.opened', tool_id: 'json-formatter', path: '/json-formatter' },
        { event_name: 'search.performed', target: 'home', properties: { q: 'jwt' } },
      ],
    })

    await telemetryApi.trackToolUsage('cloud-storage', '/cloud-storage', true)
    await telemetryApi.flush()
    expect(authSpy).toHaveBeenCalledWith('/core/telemetry/batch', {
      events: [{ event_name: 'tool.opened', tool_id: 'cloud-storage', path: '/cloud-storage', target: 'cloud-storage' }],
    })
  })
})
