import { useContext, useEffect, useState } from 'react'
import { AuthContext } from '@/core/context/authContextDef'
import type { HttpRequest } from '@/core/types/http'
import { collectionApi } from '../services/collectionApi'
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
  const auth = useContext(AuthContext)
  const isAuthenticated = Boolean(auth?.user)
  const [collectionStore, setCollectionStore] = useState<ApiCollectionStore>(() => loadCollections())
  const [history, setHistory] = useState<ApiHistoryItem[]>(() => loadHistory())
  const [envVars, setEnvVars] = useState<ApiEnvVar[]>(() => loadEnvVars())

  const updateStore = (next: ApiCollectionStore) => {
    setCollectionStore(next)
    saveCollections(next)
  }

  useEffect(() => {
    if (!isAuthenticated) return
    let active = true
    void collectionApi
      .getStore()
      .then((remote) => {
        if (active) updateStore(remote)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [isAuthenticated])

  const createFolder = (name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (isAuthenticated) {
      void collectionApi.createFolder(trimmed).then((folder) => {
        setCollectionStore((prev) => {
          const next = { ...prev, folders: [...prev.folders, folder] }
          saveCollections(next)
          return next
        })
      })
      return
    }
    updateStore(createFolderInStore(collectionStore, trimmed))
  }

  const renameFolder = (folderId: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (isAuthenticated && /^\d+$/.test(folderId)) {
      void collectionApi.renameFolder(Number(folderId), trimmed)
    }
    updateStore({
      ...collectionStore,
      folders: collectionStore.folders.map((f) => (f.id === folderId ? { ...f, name: trimmed } : f)),
    })
  }

  const deleteFolder = (folderId: string) => {
    if (collectionStore.folders.length <= 1) return
    if (isAuthenticated && /^\d+$/.test(folderId)) {
      void collectionApi.deleteFolder(Number(folderId))
    }
    const fallbackId = collectionStore.folders.find((f) => f.id !== folderId)?.id ?? 'default'
    updateStore({
      folders: collectionStore.folders.filter((f) => f.id !== folderId),
      requests: collectionStore.requests.map((r) => (r.folderId === folderId ? { ...r, folderId: fallbackId } : r)),
    })
  }

  const saveRequest = (payload: { id?: string; name: string; folderId: string; request: HttpRequest }) => {
    if (isAuthenticated && /^\d+$/.test(payload.folderId)) {
      const numericId = payload.id && /^\d+$/.test(payload.id) ? Number(payload.id) : undefined
      void collectionApi
        .saveRequest({ id: numericId, folderId: Number(payload.folderId), name: payload.name, request: payload.request })
        .then((saved) => {
          setCollectionStore((prev) => {
            const exists = prev.requests.some((r) => r.id === saved.id)
            const nextReqs = exists ? prev.requests.map((r) => (r.id === saved.id ? saved : r)) : [saved, ...prev.requests]
            const next = { ...prev, requests: nextReqs }
            saveCollections(next)
            return next
          })
        })
      return payload.id ?? `pending-${Date.now()}`
    }
    const { store, savedId } = upsertRequestInStore(collectionStore, payload)
    updateStore(store)
    return savedId
  }

  const duplicateRequest = (requestId: string) => {
    const target = collectionStore.requests.find((r) => r.id === requestId)
    if (!target) return
    saveRequest({ name: `${target.name} (Copy)`, folderId: target.folderId, request: target.request })
  }

  const deleteRequest = (requestId: string) => {
    if (isAuthenticated && /^\d+$/.test(requestId)) {
      void collectionApi.deleteRequest(Number(requestId))
    }
    updateStore({ ...collectionStore, requests: collectionStore.requests.filter((r) => r.id !== requestId) })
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
    syncMode: isAuthenticated ? ('cloud' as const) : ('local' as const),
    createFolder,
    renameFolder,
    deleteFolder,
    saveRequest,
    duplicateRequest,
    deleteRequest,
    addHistoryItem,
    clearHistory,
    updateEnvVars,
  }
}
