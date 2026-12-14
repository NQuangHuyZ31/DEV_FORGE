import { useState } from 'react'
import type { HttpRequest } from '@/core/types/http'
import type { ApiCollectionStore, ApiEnvVar, ApiHistoryItem } from '../types/apiClient'
import {
  createFolderInStore,
  loadCollections,
  loadEnvVars,
  loadHistory,
  saveCollections,
  saveEnvVars,
  saveHistory,
  upsertRequestInStore,
} from '../utils/collectionsStorage'

export function useCollections() {
  const [collectionStore, setCollectionStore] = useState<ApiCollectionStore>(() => loadCollections())
  const [history, setHistory] = useState<ApiHistoryItem[]>(() => loadHistory())
  const [envVars, setEnvVars] = useState<ApiEnvVar[]>(() => loadEnvVars())

  const updateStore = (next: ApiCollectionStore) => {
    setCollectionStore(next)
    saveCollections(next)
  }

  const createFolder = (name: string) => updateStore(createFolderInStore(collectionStore, name))

  const renameFolder = (folderId: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    updateStore({
      ...collectionStore,
      folders: collectionStore.folders.map((f) => (f.id === folderId ? { ...f, name: trimmed } : f)),
    })
  }

  const deleteFolder = (folderId: string) => {
    if (collectionStore.folders.length <= 1) return
    const fallbackId = collectionStore.folders.find((f) => f.id !== folderId)?.id ?? 'default'
    updateStore({
      folders: collectionStore.folders.filter((f) => f.id !== folderId),
      requests: collectionStore.requests.map((r) => (r.folderId === folderId ? { ...r, folderId: fallbackId } : r)),
    })
  }

  const saveRequest = (payload: { id?: string; name: string; folderId: string; request: HttpRequest }) => {
    const { store, savedId } = upsertRequestInStore(collectionStore, payload)
    updateStore(store)
    return savedId
  }

  const duplicateRequest = (requestId: string) => {
    const target = collectionStore.requests.find((r) => r.id === requestId)
    if (!target) return
    saveRequest({ name: `${target.name} (Copy)`, folderId: target.folderId, request: target.request })
  }

  const deleteRequest = (requestId: string) =>
    updateStore({ ...collectionStore, requests: collectionStore.requests.filter((r) => r.id !== requestId) })

  const importCollectionsJson = (rawJson: string): boolean => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<ApiCollectionStore>
      if (!Array.isArray(parsed.folders) || !Array.isArray(parsed.requests)) return false
      updateStore({ folders: parsed.folders, requests: parsed.requests })
      return true
    } catch {
      return false
    }
  }

  const addHistoryItem = (item: ApiHistoryItem) => {
    const next = [item, ...history].slice(0, 50)
    setHistory(next)
    saveHistory(next)
  }

  const clearHistory = () => {
    setHistory([])
    saveHistory([])
  }

  const updateEnvVars = (vars: ApiEnvVar[]) => {
    setEnvVars(vars)
    saveEnvVars(vars)
  }

  return {
    collectionStore,
    history,
    envVars,
    createFolder,
    renameFolder,
    deleteFolder,
    saveRequest,
    duplicateRequest,
    deleteRequest,
    importCollectionsJson,
    addHistoryItem,
    clearHistory,
    updateEnvVars,
  }
}
