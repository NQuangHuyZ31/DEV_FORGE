import { useContext, useEffect, useState } from 'react'
import { AuthContext } from '@/core/context/authContextDef'
import { useAppDispatch, useAppSelector } from '@/core/store/hooks'
import type { HttpRequest } from '@/core/types/http'
import { collectionApi } from '../services/collectionApi'
import {
  removeCloudFolder,
  removeCloudRequest,
  renameCloudFolder,
  setCloudCollections,
} from '../store/apiClientSlice'
import {
  createCollectionFolder,
  fetchCollectionsStore,
  saveCollectionRequest,
} from '../store/apiClientThunks'
import type { ApiCollectionStore } from '../types/apiClient'
import { parseCollectionImport } from '../utils/collectionImporter'
import {
  createFolderInStore,
  loadCollections,
  saveCollections,
  upsertRequestInStore,
} from '../utils/collectionsStorage'
import { useRequestHistory } from './useRequestHistory'

const EMPTY_CLOUD_STORE: ApiCollectionStore = { folders: [], requests: [] }

export function useCollections() {
  const isAuthenticated = Boolean(useContext(AuthContext)?.user)
  const dispatch = useAppDispatch()
  const cloudStore = useAppSelector((s) => s.apiClient?.collections ?? EMPTY_CLOUD_STORE)
  const [guestStore, setGuestStore] = useState<ApiCollectionStore>(() => loadCollections())
  const { history, addHistoryItem, clearHistory } = useRequestHistory()

  const collectionStore = isAuthenticated ? cloudStore : guestStore

  useEffect(() => {
    if (!isAuthenticated) return
    void dispatch(fetchCollectionsStore())
  }, [dispatch, isAuthenticated])

  const updateGuest = (next: ApiCollectionStore) => {
    setGuestStore(next)
    saveCollections(next)
  }

  const createFolder = (name: string, parentId?: string | null) => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (isAuthenticated) {
      const numericParent = parentId && /^\d+$/.test(parentId) ? Number(parentId) : null
      void dispatch(createCollectionFolder({ name: trimmed, parentId: numericParent }))
      return
    }
    updateGuest(createFolderInStore(guestStore, trimmed, parentId))
  }

  const renameFolder = (folderId: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (isAuthenticated && /^\d+$/.test(folderId)) {
      void collectionApi.renameFolder(Number(folderId), trimmed)
      dispatch(renameCloudFolder({ folderId, name: trimmed }))
      return
    }
    updateGuest({ ...guestStore, folders: guestStore.folders.map((f) => (f.id === folderId ? { ...f, name: trimmed } : f)) })
  }

  const deleteFolder = (folderId: string) => {
    if (collectionStore.folders.length <= 1) return
    const target = collectionStore.folders.find((f) => f.id === folderId)
    const fallbackId = collectionStore.folders.find((f) => f.id !== folderId)?.id ?? 'default'
    const nextParentId = target?.parentId ?? null
    if (isAuthenticated && /^\d+$/.test(folderId)) {
      void collectionApi.deleteFolder(Number(folderId))
      dispatch(removeCloudFolder({ folderId, fallbackId, nextParentId }))
      return
    }
    updateGuest({
      folders: guestStore.folders.filter((f) => f.id !== folderId).map((f) => (f.parentId === folderId ? { ...f, parentId: nextParentId } : f)),
      requests: guestStore.requests.map((r) => (r.folderId === folderId ? { ...r, folderId: fallbackId } : r)),
    })
  }

  const saveRequest = (payload: { id?: string; name: string; folderId: string; request: HttpRequest }) => {
    if (isAuthenticated && /^\d+$/.test(payload.folderId)) {
      const numericId = payload.id && /^\d+$/.test(payload.id) ? Number(payload.id) : undefined
      void dispatch(saveCollectionRequest({ id: numericId, folderId: Number(payload.folderId), name: payload.name, request: payload.request }))
      return payload.id ?? `pending-${Date.now()}`
    }
    const { store, savedId } = upsertRequestInStore(guestStore, payload)
    updateGuest(store)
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
      dispatch(removeCloudRequest(requestId))
      return
    }
    updateGuest({ ...guestStore, requests: guestStore.requests.filter((r) => r.id !== requestId) })
  }

  const importCollection = async (rawJson: string): Promise<boolean> => {
    const imported = parseCollectionImport(rawJson)
    if (!imported) return false
    if (!isAuthenticated) {
      updateGuest({ folders: [...guestStore.folders, ...imported.folders], requests: [...imported.requests, ...guestStore.requests] })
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
      if (targetFolderId > 0) await collectionApi.saveRequest({ folderId: targetFolderId, name: req.name, request: req.request })
    }
    dispatch(setCloudCollections(await collectionApi.getStore()))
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
