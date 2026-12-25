import { useCallback, useState } from 'react'
import type { ToolId } from '@/core/types/tools'
import { getJsonStorageItem, setJsonStorageItem } from '@/core/utils/storage'

const PINNED_KEY = 'devforge_pinned_tools'
const COLLAPSED_KEY = 'devforge_collapsed_groups'

export function useSidebarPrefs() {
  const [pinnedIds, setPinnedIds] = useState<ToolId[]>(() => getJsonStorageItem<ToolId[]>(PINNED_KEY, []))
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>(() =>
    getJsonStorageItem<string[]>(COLLAPSED_KEY, []),
  )

  const togglePin = useCallback((id: ToolId) => {
    setPinnedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      setJsonStorageItem(PINNED_KEY, next)
      return next
    })
  }, [])

  const toggleGroup = useCallback((category: string) => {
    setCollapsedGroups((prev) => {
      const next = prev.includes(category) ? prev.filter((item) => item !== category) : [...prev, category]
      setJsonStorageItem(COLLAPSED_KEY, next)
      return next
    })
  }, [])

  return { pinnedIds, collapsedGroups, togglePin, toggleGroup }
}
