import { useCallback, useEffect, useRef, useState } from 'react'
import { maintenanceApi } from '@/core/services/maintenance/maintenanceApi'
import { DEFAULT_MAINTENANCE_SETTINGS, type MaintenanceSettings } from '@/core/types/maintenance'

export function useMaintenanceMode() {
  const [settings, setSettings] = useState<MaintenanceSettings>(DEFAULT_MAINTENANCE_SETTINGS)
  const [saving, setSaving] = useState(false)
  const lastSyncRef = useRef(0)

  const syncNow = useCallback(async (force = false) => {
    const now = Date.now()
    if (!force && now - lastSyncRef.current < 15_000) return
    lastSyncRef.current = now
    try {
      const remote = await maintenanceApi.getCurrent()
      setSettings(remote)
    } catch {
      // Fail-open on network/cold-start errors so users are never falsely locked out
    }
  }, [])

  useEffect(() => {
    let active = true
    const fetchLatest = (force: boolean) => {
      const now = Date.now()
      if (!force && now - lastSyncRef.current < 15_000) return
      lastSyncRef.current = now
      void maintenanceApi
        .getCurrent()
        .then((remote) => {
          if (active) setSettings(remote)
        })
        .catch(() => {
          // Fail-open on network/cold-start errors
        })
    }

    fetchLatest(true)
    const onVisible = () => {
      if (document.visibilityState === 'visible') fetchLatest(false)
    }
    const onFocus = () => fetchLatest(false)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onFocus)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onFocus)
    }
  }, [])

  const updateSettings = useCallback(async (next: MaintenanceSettings): Promise<MaintenanceSettings> => {
    setSaving(true)
    try {
      const saved = await maintenanceApi.update(next)
      setSettings(saved)
      return saved
    } finally {
      setSaving(false)
    }
  }, [])

  return {
    settings,
    saving,
    refresh: () => syncNow(true),
    updateSettings,
  }
}
