import type { HttpRequest } from '@/core/types/http'
import { getStorageItem, setStorageItem } from '@/core/utils/storage'
import type { ApiCollectionStore, ApiEnvVar, ApiEnvironmentProfile, ApiHistoryItem } from '../types/apiClient'

const COLLECTIONS_KEY = 'devforge:api-client:collections:v1'
const HISTORY_KEY = 'devforge:api-client:history:v1'
const ENV_KEY = 'devforge:api-client:env:v1'
const ENV_PROFILES_KEY = 'devforge:api-client:env-profiles:v1'

const DEFAULT_STORE: ApiCollectionStore = {
  folders: [{ id: 'default', name: 'General', parentId: null, createdAt: new Date(0).toISOString() }],
  requests: [],
}

export function loadCollections(): ApiCollectionStore {
  const raw = getStorageItem(COLLECTIONS_KEY)
  if (!raw) return DEFAULT_STORE
  try {
    const parsed = JSON.parse(raw) as Partial<ApiCollectionStore>
    return {
      folders: Array.isArray(parsed.folders) && parsed.folders.length > 0 ? parsed.folders : DEFAULT_STORE.folders,
      requests: Array.isArray(parsed.requests) ? parsed.requests : [],
    }
  } catch {
    return DEFAULT_STORE
  }
}

export function saveCollections(store: ApiCollectionStore): void {
  setStorageItem(COLLECTIONS_KEY, JSON.stringify(store))
}

export function createFolderInStore(store: ApiCollectionStore, name: string, parentId?: string | null): ApiCollectionStore {
  const trimmed = name.trim()
  if (!trimmed) return store
  return {
    ...store,
    folders: [
      ...store.folders,
      { id: `fld-${Date.now()}`, name: trimmed, parentId: parentId ?? null, createdAt: new Date().toISOString() },
    ],
  }
}

export function upsertRequestInStore(
  store: ApiCollectionStore,
  payload: { id?: string; name: string; folderId: string; request: HttpRequest },
): { store: ApiCollectionStore; savedId: string } {
  const now = new Date().toISOString()
  const existingIdx = payload.id ? store.requests.findIndex((r) => r.id === payload.id) : -1
  const savedId = existingIdx >= 0 ? (payload.id as string) : `req-${Date.now()}`
  const item = { id: savedId, name: payload.name.trim() || 'Untitled Request', folderId: payload.folderId, request: payload.request, updatedAt: now }

  const nextRequests =
    existingIdx >= 0
      ? store.requests.map((r, i) => (i === existingIdx ? item : r))
      : [item, ...store.requests]

  return { store: { ...store, requests: nextRequests }, savedId }
}

export function loadHistory(): ApiHistoryItem[] {
  const raw = getStorageItem(HISTORY_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as ApiHistoryItem[]) : []
  } catch {
    return []
  }
}

export function saveHistory(items: ApiHistoryItem[]): void {
  setStorageItem(HISTORY_KEY, JSON.stringify(items.slice(0, 50)))
}

export function loadEnvVars(): ApiEnvVar[] {
  const raw = getStorageItem(ENV_KEY)
  if (!raw) return [{ id: 'env-1', key: 'baseUrl', value: 'https://jsonplaceholder.typicode.com', enabled: true }]
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as ApiEnvVar[]) : []
  } catch {
    return []
  }
}

export function saveEnvVars(vars: ApiEnvVar[]): void {
  setStorageItem(ENV_KEY, JSON.stringify(vars))
}

export function loadEnvProfiles(): ApiEnvironmentProfile[] {
  const raw = getStorageItem(ENV_PROFILES_KEY)
  if (!raw) {
    return [{ id: 'env-default', name: 'Default', variables: loadEnvVars(), isActive: true }]
  }
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0
      ? (parsed as ApiEnvironmentProfile[])
      : [{ id: 'env-default', name: 'Default', variables: [], isActive: true }]
  } catch {
    return [{ id: 'env-default', name: 'Default', variables: [], isActive: true }]
  }
}

export function saveEnvProfiles(profiles: ApiEnvironmentProfile[]): void {
  setStorageItem(ENV_PROFILES_KEY, JSON.stringify(profiles))
}
