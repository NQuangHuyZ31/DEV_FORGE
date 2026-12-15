import { useCloudSyncStore } from '@/core/hooks/useCloudSyncStore'
import type { HttpRequest } from '@/core/types/http'
import { collectionApi } from '../services/collectionApi'
import type { ApiCollectionStore } from '../types/apiClient'
import {
  createFolderInStore,
  loadCollections,
  saveCollections,
  upsertRequestInStore,
} from '../utils/collectionsStorage'
import { parseCollectionImport } from '../utils/collectionImporter'
import { useRequestHistory } from './useRequestHistory'

const EMPTY_CLOUD_STORE: ApiCollectionStore = { folders: [], requests: [] }

export function useCollections() {
  const { isAuthenticated, store: collectionStore, guestStore, updateGuestStore, updateCloudStore } =
    useCloudSyncStore<ApiCollectionStore>({
      emptyCloudStore: EMPTY_CLOUD_STORE,
      loadGuestStore: loadCollections,
      saveGuestStore: saveCollections,
      fetchCloudStore: () => collectionApi.getStore(),
    })

  const { history, addHistoryItem, clearHistory } = useRequestHistory()

  const createFolder = (name: string, parentId?: string | null) => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (isAuthenticated) {
      const numericParent = parentId && /^\d+$/.test(parentId) ? Number(parentId) : null
      void collectionApi.createFolder(trimmed, numericParent).then((folder) => {
        updateCloudStore((base) => ({ ...base, folders: [...base.folders, folder] }))
      })
      return
    }
    updateGuestStore(createFolderInStore(guestStore, trimmed, parentId))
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
    const target = collectionStore.folders.find((f) => f.id === folderId)
    const fallbackId = collectionStore.folders.find((f) => f.id !== folderId)?.id ?? 'default'
    const nextParentId = target?.parentId ?? null
    const removeFolder = (current: ApiCollectionStore): ApiCollectionStore => ({
      folders: current.folders
        .filter((f) => f.id !== folderId)
        .map((f) => (f.parentId === folderId ? { ...f, parentId: nextParentId } : f)),
      requests: current.requests.map((r) => (r.folderId === folderId ? { ...r, folderId: fallbackId } : r)),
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

  const importCollection = async (rawJson: string): Promise<boolean> => {
    const imported = parseCollectionImport(rawJson)
    if (!imported) return false
    if (!isAuthenticated) {
      updateGuestStore({
        folders: [...guestStore.folders, ...imported.folders],
        requests: [...imported.requests, ...guestStore.requests],
      })
      return true
    }
    const idMap = new Map<string, string>()
    for (const fld of imported.folders) {
      const mappedParent = fld.parentId && idMap.has(fld.parentId) ? Number(idMap.get(fld.parentId)) : null
      const created = await collectionApi.createFolder(fld.name, mappedParent)
      idMap.set(fld.id, created.id)
    }
    for (const req of imported.requests) {
      const targetFolderId = Number(idMap.get(req.folderId) ?? collectionStore.folders[0]?.id ?? 0)
      if (targetFolderId > 0) {
        await collectionApi.saveRequest({ folderId: targetFolderId, name: req.name, request: req.request })
      }
    }
    const fresh = await collectionApi.getStore()
    updateCloudStore(() => fresh)
    return true
  }

  return {
    collectionStore,
    history,
    syncMode: isAuthenticated ? ('cloud' as const) : ('local' as const),
    createFolder,
    renameFolder,
    deleteFolder,
    saveRequest,
    duplicateRequest,
    deleteRequest,
    importCollection,
    addHistoryItem,
    clearHistory,
  }
}
