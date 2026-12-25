import { useCallback, useState } from 'react'
import { useAuth } from '@/core/hooks/useAuth'
import { authApi } from '@/core/services/auth/authApi'
import type { ToolId } from '@/core/types/tools'
import { getJsonStorageItem, setJsonStorageItem } from '@/core/utils/storage'

const PINNED_PREFIX = 'devforge_pinned_tools'
const COLLAPSED_PREFIX = 'devforge_collapsed_groups'

interface SidebarOverride {
  scope: string
  pinned?: ToolId[]
  collapsed?: string[]
}

export function useSidebarPrefs() {
  const { user } = useAuth()
  const scope = user ? `user_${user.id}` : 'guest'
  const [override, setOverride] = useState<SidebarOverride>({ scope })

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
      setOverride((prev) => ({ ...(prev.scope === scope ? prev : { scope }), scope, pinned: next }))
      setJsonStorageItem(`${PINNED_PREFIX}:${scope}`, next)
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
      setOverride((prev) => ({ ...(prev.scope === scope ? prev : { scope }), scope, collapsed: next }))
      setJsonStorageItem(`${COLLAPSED_PREFIX}:${scope}`, next)
      if (user) {
        void authApi.updatePreferences({ collapsed_groups: next }).catch(() => {})
      }
    },
    [collapsedGroups, scope, user],
  )

  return { pinnedIds, collapsedGroups, togglePin, toggleGroup }
}
