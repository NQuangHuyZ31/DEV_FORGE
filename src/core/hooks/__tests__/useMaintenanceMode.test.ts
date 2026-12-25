// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { useMaintenanceMode } from '../useMaintenanceMode'
import { maintenanceApi } from '@/core/services/maintenance/maintenanceApi'
import { DEFAULT_MAINTENANCE_SETTINGS } from '@/core/types/maintenance'

vi.mock('@/core/services/maintenance/maintenanceApi', () => ({
  maintenanceApi: {
    getCurrent: vi.fn(),
    update: vi.fn(),
  },
}))

describe('useMaintenanceMode', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('hydrates enabled maintenance state immediately from cache with checking=false', async () => {
    localStorage.setItem(
      'devforge_maintenance_cache',
      JSON.stringify({ ...DEFAULT_MAINTENANCE_SETTINGS, enabled: true, title: 'Scheduled Maintenance' }),
    )
    vi.mocked(maintenanceApi.getCurrent).mockResolvedValue({
      ...DEFAULT_MAINTENANCE_SETTINGS,
      enabled: true,
      title: 'Scheduled Maintenance',
    })

    const { result } = renderHook(() => useMaintenanceMode())
    expect(result.current.settings.enabled).toBe(true)
    expect(result.current.checking).toBe(false)

    await waitFor(() => expect(maintenanceApi.getCurrent).toHaveBeenCalledTimes(1))
  })

  it('starts checking=true when cache is empty and clears checking after initial fetch', async () => {
    vi.mocked(maintenanceApi.getCurrent).mockResolvedValue({
      ...DEFAULT_MAINTENANCE_SETTINGS,
      enabled: true,
    })

    const { result } = renderHook(() => useMaintenanceMode())
    expect(result.current.checking).toBe(true)

    await waitFor(() => expect(result.current.checking).toBe(false))
    expect(result.current.settings.enabled).toBe(true)
    expect(JSON.parse(localStorage.getItem('devforge_maintenance_cache') ?? '{}').enabled).toBe(true)
  })

  it('fails open when initial fetch rejects', async () => {
    vi.mocked(maintenanceApi.getCurrent).mockRejectedValue(new Error('Network error'))

    const { result } = renderHook(() => useMaintenanceMode())
    expect(result.current.checking).toBe(true)

    await waitFor(() => expect(result.current.checking).toBe(false))
    expect(result.current.settings.enabled).toBe(false)
  })
})
