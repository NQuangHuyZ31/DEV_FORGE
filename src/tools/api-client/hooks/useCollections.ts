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

const EMPTY_CLOUD_STORE: ApiCollectionStore = { folders: [], requests: [] }

export function useCollections() {
  const auth = useContext(AuthContext)
  const isAuthenticated = Boolean(auth?.user)
  const [guestStore, setGuestStore] = useState<ApiCollectionStore>(() => loadCollections())
  const [cloudStore, setCloudStore] = useState<ApiCollectionStore | null>(null)
  const [history, setHistory] = useState<ApiHistoryItem[]>(() => loadHistory())
  const [envVars, setEnvVars] = useState<ApiEnvVar[]>(() => loadEnvVars())

  const collectionStore = isAuthenticated ? (cloudStore ?? EMPTY_CLOUD_STORE) : guestStore

  const updateGuestStore = (next: ApiCollectionStore) => {
    setGuestStore(next)
    saveCollections(next)
  }

  useEffect(() => {
    if (!isAuthenticated) return
    let active = true
    void collectionApi
      .getStore()
      .then((remote) => {
        if (active) setCloudStore(remote)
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
        setCloudStore((prev) => {
          const base = prev ?? EMPTY_CLOUD_STORE
          return { ...base, folders: [...base.folders, folder] }
        })
      })
      return
    }
    updateGuestStore(createFolderInStore(guestStore, trimmed))
  }

  const renameFolder = (folderId: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (isAuthenticated && /^\d+$/.test(folderId)) {
      void collectionApi.renameFolder(Number(folderId), trimmed)
      setCloudStore((prev) => {
        const base = prev ?? EMPTY_CLOUD_STORE
        return { ...base, folders: base.folders.map((f) => (f.id === folderId ? { ...f, name: trimmed } : f)) }
      })
      return
    }
    updateGuestStore({
      ...guestStore,
      folders: guestStore.folders.map((f) => (f.id === folderId ? { ...f, name: trimmed } : f)),
    })
  }

  const deleteFolder = (folderId: string) => {
    if (collectionStore.folders.length <= 1) return
    const fallbackId = collectionStore.folders.find((f) => f.id !== folderId)?.id ?? 'default'
    if (isAuthenticated && /^\d+$/.test(folderId)) {
      void collectionApi.deleteFolder(Number(folderId))
      setCloudStore((prev) => {
        const base = prev ?? EMPTY_CLOUD_STORE
        return {
          folders: base.folders.filter((f) => f.id !== folderId),
          requests: base.requests.map((r) => (r.folderId === folderId ? { ...r, folderId: fallbackId } : r)),
        }
      })
      return
    }
    updateGuestStore({
      folders: guestStore.folders.filter((f) => f.id !== folderId),
      requests: guestStore.requests.map((r) => (r.folderId === folderId ? { ...r, folderId: fallbackId } : r)),
    })
  }

  const saveRequest = (payload: { id?: string; name: string; folderId: string; request: HttpRequest }) => {
    if (isAuthenticated && /^\d+$/.test(payload.folderId)) {
      const numericId = payload.id && /^\d+$/.test(payload.id) ? Number(payload.id) : undefined
      void collectionApi
        .saveRequest({ id: numericId, folderId: Number(payload.folderId), name: payload.name, request: payload.request })
        .then((saved) => {
          setCloudStore((prev) => {
            const base = prev ?? EMPTY_CLOUD_STORE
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
      setCloudStore((prev) => {
        const base = prev ?? EMPTY_CLOUD_STORE
        return { ...base, requests: base.requests.filter((r) => r.id !== requestId) }
      })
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
