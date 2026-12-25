import { useCallback, useEffect, useState } from 'react'
import type { ToolId } from '@/core/types/tools'
import { getStorageItem, setStorageItem } from '@/core/utils/storage'

const RECENT_TOOLS_KEY = 'devforge_recent_tools'
const FAVORITE_TOOLS_KEY = 'devforge_favorite_tools'
const MAX_RECENT_TOOLS = 6

function readToolIds(key: string): ToolId[] {
  const raw = getStorageItem(key)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((item): item is ToolId => typeof item === 'string') : []
  } catch {
    return []
  }
}

export function recordRecentTool(id: ToolId): void {
  const current = readToolIds(RECENT_TOOLS_KEY)
  const next = [id, ...current.filter((item) => item !== id)].slice(0, MAX_RECENT_TOOLS)
  setStorageItem(RECENT_TOOLS_KEY, JSON.stringify(next))
}

export function useToolHistory() {
  const [recentIds, setRecentIds] = useState<ToolId[]>(() => readToolIds(RECENT_TOOLS_KEY))
  const [favoriteIds, setFavoriteIds] = useState<ToolId[]>(() => readToolIds(FAVORITE_TOOLS_KEY))

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === RECENT_TOOLS_KEY) setRecentIds(readToolIds(RECENT_TOOLS_KEY))
      if (e.key === FAVORITE_TOOLS_KEY) setFavoriteIds(readToolIds(FAVORITE_TOOLS_KEY))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const toggleFavorite = useCallback((id: ToolId) => {
    setFavoriteIds((prev) => {
      const exists = prev.includes(id)
      const next = exists ? prev.filter((item) => item !== id) : [id, ...prev]
      setStorageItem(FAVORITE_TOOLS_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  return { recentIds, favoriteIds, toggleFavorite }
}
