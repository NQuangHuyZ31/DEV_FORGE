import { useState } from 'react'
import { useCloudSyncStore } from '@/core/hooks/useCloudSyncStore'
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

const EMPTY_CLOUD_STORE: ApiCollectionStore = { folders: [], requests: [] }

export function useCollections() {
  const { isAuthenticated, store: collectionStore, guestStore, updateGuestStore, updateCloudStore } =
    useCloudSyncStore<ApiCollectionStore>({
      emptyCloudStore: EMPTY_CLOUD_STORE,
      loadGuestStore: loadCollections,
      saveGuestStore: saveCollections,
      fetchCloudStore: () => collectionApi.getStore(),
    })

  const [history, setHistory] = useState<ApiHistoryItem[]>(() => loadHistory())
  const [envVars, setEnvVars] = useState<ApiEnvVar[]>(() => loadEnvVars())

  const createFolder = (name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (isAuthenticated) {
      void collectionApi.createFolder(trimmed).then((folder) => {
        updateCloudStore((base) => ({ ...base, folders: [...base.folders, folder] }))
      })
      return
    }
    updateGuestStore(createFolderInStore(guestStore, trimmed))
  }

  const renameFolder = (folderId: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    const mapFolders = (folders: ApiCollectionStore['folders']) =>
      folders.map((f) => (f.id === folderId ? { ...f, name: trimmed } : f))

    if (isAuthenticated && /^\d+$/.test(folderId)) {
      void collectionApi.renameFolder(Number(folderId), trimmed)
      updateCloudStore((base) => ({ ...base, folders: mapFolders(base.folders) }))
      return
    }
    updateGuestStore({ ...guestStore, folders: mapFolders(guestStore.folders) })
  }

  const deleteFolder = (folderId: string) => {
    if (collectionStore.folders.length <= 1) return
    const fallbackId = collectionStore.folders.find((f) => f.id !== folderId)?.id ?? 'default'
    const removeFolder = (target: ApiCollectionStore): ApiCollectionStore => ({
      folders: target.folders.filter((f) => f.id !== folderId),
      requests: target.requests.map((r) => (r.folderId === folderId ? { ...r, folderId: fallbackId } : r)),
    })

    if (isAuthenticated && /^\d+$/.test(folderId)) {
      void collectionApi.deleteFolder(Number(folderId))
      updateCloudStore(removeFolder)
      return
    }
    updateGuestStore(removeFolder(guestStore))
  }

  const saveRequest = (payload: { id?: string; name: string; folderId: string; request: HttpRequest }) => {
    if (isAuthenticated && /^\d+$/.test(payload.folderId)) {
      const numericId = payload.id && /^\d+$/.test(payload.id) ? Number(payload.id) : undefined
      void collectionApi
        .saveRequest({ id: numericId, folderId: Number(payload.folderId), name: payload.name, request: payload.request })
        .then((saved) => {
          updateCloudStore((base) => {
            const exists = base.requests.some((r) => r.id === saved.id)
            const nextReqs = exists ? base.requests.map((r) => (r.id === saved.id ? saved : r)) : [saved, ...base.requests]
            return { ...base, requests: nextReqs }
          })
        })
      return payload.id ?? `pending-${Date.now()}`
    }
    const { store, savedId } = upsertRequestInStore(guestStore, payload)
    updateGuestStore(store)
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
      updateCloudStore((base) => ({ ...base, requests: base.requests.filter((r) => r.id !== requestId) }))
      return
    }
    updateGuestStore({ ...guestStore, requests: guestStore.requests.filter((r) => r.id !== requestId) })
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
    addHistoryItem: (item: ApiHistoryItem) => {
      const next = [item, ...history].slice(0, 50)
      setHistory(next)
      saveHistory(next)
    },
    clearHistory: () => {
      setHistory([])
      saveHistory([])
    },
    updateEnvVars: (vars: ApiEnvVar[]) => {
      setEnvVars(vars)
      saveEnvVars(vars)
    },
  }
}
