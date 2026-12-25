import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/core/hooks/useAuth'
import { authApi } from '@/core/services/auth/authApi'
import type { ToolId } from '@/core/types/tools'
import { getJsonStorageItem, setJsonStorageItem } from '@/core/utils/storage'

const PINNED_PREFIX = 'devforge_pinned_tools'
const COLLAPSED_PREFIX = 'devforge_collapsed_groups'
const PREFS_SYNC_EVENT = 'devforge:sidebar-prefs-changed'

interface SidebarOverride {
  scope: string
  pinned?: ToolId[]
  collapsed?: string[]
}

export function useSidebarPrefs() {
  const { user } = useAuth()
  const scope = user ? `user_${user.id}` : 'guest'
  const [override, setOverride] = useState<SidebarOverride>({ scope })

  useEffect(() => {
    const syncFromStorage = () => {
      setOverride({
        scope,
        pinned: getJsonStorageItem<ToolId[]>(`${PINNED_PREFIX}:${scope}`, []),
        collapsed: getJsonStorageItem<string[]>(`${COLLAPSED_PREFIX}:${scope}`, []),
      })
    }

    const onLocalSync = (e: Event) => {
      const detail = (e as CustomEvent<SidebarOverride>).detail
      if (detail?.scope === scope) {
        setOverride((prev) => ({ ...(prev.scope === scope ? prev : { scope }), ...detail }))
      }
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === `${PINNED_PREFIX}:${scope}` || e.key === `${COLLAPSED_PREFIX}:${scope}`) {
        syncFromStorage()
      }
    }

    window.addEventListener(PREFS_SYNC_EVENT, onLocalSync)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(PREFS_SYNC_EVENT, onLocalSync)
      window.removeEventListener('storage', onStorage)
    }
  }, [scope])

  const activeOverride = override.scope === scope ? override : null
  const pinnedIds =
    activeOverride?.pinned ??
    user?.ui_preferences?.pinned_tools ??
    getJsonStorageItem<ToolId[]>(`${PINNED_PREFIX}:${scope}`, [])
  const collapsedGroups =
    activeOverride?.collapsed ??
    user?.ui_preferences?.collapsed_groups ??
    getJsonStorageItem<string[]>(`${COLLAPSED_PREFIX}:${scope}`, [])

  const togglePin = useCallback(
    (id: ToolId) => {
      const next = pinnedIds.includes(id) ? pinnedIds.filter((item) => item !== id) : [...pinnedIds, id]
      const patch: SidebarOverride = { scope, pinned: next }
      setOverride((prev) => ({ ...(prev.scope === scope ? prev : { scope }), ...patch }))
      setJsonStorageItem(`${PINNED_PREFIX}:${scope}`, next)
      window.dispatchEvent(new CustomEvent<SidebarOverride>(PREFS_SYNC_EVENT, { detail: patch }))
      if (user) {
        void authApi.updatePreferences({ pinned_tools: next }).catch(() => {})
      }
    },
    [pinnedIds, scope, user],
  )

  const toggleGroup = useCallback(
    (category: string) => {
      const next = collapsedGroups.includes(category)
        ? collapsedGroups.filter((item) => item !== category)
        : [...collapsedGroups, category]
      const patch: SidebarOverride = { scope, collapsed: next }
      setOverride((prev) => ({ ...(prev.scope === scope ? prev : { scope }), ...patch }))
      setJsonStorageItem(`${COLLAPSED_PREFIX}:${scope}`, next)
      window.dispatchEvent(new CustomEvent<SidebarOverride>(PREFS_SYNC_EVENT, { detail: patch }))
      if (user) {
        void authApi.updatePreferences({ collapsed_groups: next }).catch(() => {})
      }
    },
    [collapsedGroups, scope, user],
  )

  return { pinnedIds, collapsedGroups, togglePin, toggleGroup }
}
