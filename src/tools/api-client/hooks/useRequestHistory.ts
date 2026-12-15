import { useState } from 'react'
import type { ApiHistoryItem } from '../types/apiClient'
import { loadHistory, saveHistory } from '../utils/collectionsStorage'

export function useRequestHistory() {
  const [history, setHistory] = useState<ApiHistoryItem[]>(() => loadHistory())

  const addHistoryItem = (item: ApiHistoryItem) => {
    const next = [item, ...history].slice(0, 50)
    setHistory(next)
    saveHistory(next)
  }

  const clearHistory = () => {
    setHistory([])
    saveHistory([])
  }

  return { history, addHistoryItem, clearHistory }
}
