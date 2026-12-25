import { useCallback, useEffect, useRef, useState } from 'react'
import { maintenanceApi } from '@/core/services/maintenance/maintenanceApi'
import { DEFAULT_MAINTENANCE_SETTINGS, type MaintenanceSettings } from '@/core/types/maintenance'
import { getJsonStorageItem, setJsonStorageItem } from '@/core/utils/storage'

const CACHE_KEY = 'devforge_maintenance_cache'
const INITIAL_CHECK_TIMEOUT_MS = 1500

export function useMaintenanceMode() {
  const [settings, setSettings] = useState<MaintenanceSettings>(() =>
    getJsonStorageItem<MaintenanceSettings>(CACHE_KEY, DEFAULT_MAINTENANCE_SETTINGS),
  )
  const [checking, setChecking] = useState<boolean>(() => !settings.enabled)
  const [saving, setSaving] = useState(false)
  const lastSyncRef = useRef(0)

  const applyRemote = useCallback((remote: MaintenanceSettings) => {
    setSettings(remote)
    setJsonStorageItem(CACHE_KEY, remote)
  }, [])

  const syncNow = useCallback(async (force = false) => {
    const now = Date.now()
    if (!force && now - lastSyncRef.current < 15_000) return
    lastSyncRef.current = now
    try {
      applyRemote(await maintenanceApi.getCurrent())
    } catch {
      // Fail-open on network/cold-start errors so users are never falsely locked out
    } finally {
      setChecking(false)
    }
  }, [applyRemote])

  useEffect(() => {
    let active = true
    const failOpenTimer = window.setTimeout(() => {
      if (active) setChecking(false)
    }, INITIAL_CHECK_TIMEOUT_MS)

    const fetchLatest = (force: boolean) => {
      const now = Date.now()
      if (!force && now - lastSyncRef.current < 15_000) return
      lastSyncRef.current = now
      void maintenanceApi
        .getCurrent()
        .then((remote) => {
          if (active) applyRemote(remote)
        })
        .catch(() => {
          // Fail-open on network/cold-start errors
        })
        .finally(() => {
          if (active) setChecking(false)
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
      window.clearTimeout(failOpenTimer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onFocus)
    }
  }, [applyRemote])

  const updateSettings = useCallback(async (next: MaintenanceSettings): Promise<MaintenanceSettings> => {
    setSaving(true)
    try {
      const saved = await maintenanceApi.update(next)
      applyRemote(saved)
      return saved
    } finally {
      setSaving(false)
    }
  }, [applyRemote])

  return {
    settings,
    checking,
    saving,
    refresh: () => syncNow(true),
    updateSettings,
  }
}
