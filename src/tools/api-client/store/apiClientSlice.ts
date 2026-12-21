import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { rootReducer } from '@/core/store/store'
import type { ApiCollectionStore, ApiEnvironmentProfile } from '../types/apiClient'
import {
  createCollectionFolder,
  fetchCollectionsStore,
  fetchEnvironmentsList,
  saveCollectionRequest,
  saveEnvironmentProfile,
} from './apiClientThunks'

export interface ApiClientCloudState {
  collections: ApiCollectionStore
  environments: ApiEnvironmentProfile[]
  loading: boolean
  error: string | null
}

const initialState: ApiClientCloudState = {
  collections: { folders: [], requests: [] },
  environments: [],
  loading: false,
  error: null,
}

export const apiClientSlice = createSlice({
  name: 'apiClient',
  initialState,
  reducers: {
    setCloudCollections(state, action: PayloadAction<ApiCollectionStore>) {
      state.collections = action.payload
    },
    renameCloudFolder(state, action: PayloadAction<{ folderId: string; name: string }>) {
      state.collections.folders = state.collections.folders.map((f) =>
        f.id === action.payload.folderId ? { ...f, name: action.payload.name } : f,
      )
    },
    removeCloudFolder(state, action: PayloadAction<{ folderId: string; fallbackId: string; nextParentId: string | null }>) {
      const { folderId, fallbackId, nextParentId } = action.payload
      state.collections.folders = state.collections.folders
        .filter((f) => f.id !== folderId)
        .map((f) => (f.parentId === folderId ? { ...f, parentId: nextParentId } : f))
      state.collections.requests = state.collections.requests.map((r) =>
        r.folderId === folderId ? { ...r, folderId: fallbackId } : r,
      )
    },
    removeCloudRequest(state, action: PayloadAction<string>) {
      state.collections.requests = state.collections.requests.filter((r) => r.id !== action.payload)
    },
    setCloudEnvironments(state, action: PayloadAction<ApiEnvironmentProfile[]>) {
      state.environments = action.payload
    },
    activateCloudEnvironment(state, action: PayloadAction<string>) {
      state.environments = state.environments.map((p) => ({ ...p, isActive: p.id === action.payload }))
    },
    removeCloudEnvironment(state, action: PayloadAction<string>) {
      const filtered = state.environments.filter((p) => p.id !== action.payload)
      if (!filtered.some((p) => p.isActive) && filtered[0]) {
        filtered[0] = { ...filtered[0], isActive: true }
      }
      state.environments = filtered
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCollectionsStore.pending, (state) => { state.loading = true; state.error = null })
      .addCase(fetchCollectionsStore.fulfilled, (state, action) => { state.loading = false; state.collections = action.payload })
      .addCase(fetchCollectionsStore.rejected, (state, action) => { state.loading = false; state.error = action.payload ?? null })
      .addCase(createCollectionFolder.fulfilled, (state, action) => {
        state.collections.folders.push(action.payload)
      })
      .addCase(saveCollectionRequest.fulfilled, (state, action) => {
        const saved = action.payload
        const exists = state.collections.requests.some((r) => r.id === saved.id)
        state.collections.requests = exists
          ? state.collections.requests.map((r) => (r.id === saved.id ? saved : r))
          : [saved, ...state.collections.requests]
      })
      .addCase(fetchEnvironmentsList.fulfilled, (state, action) => {
        state.environments = action.payload
      })
      .addCase(saveEnvironmentProfile.fulfilled, (state, action) => {
        const saved = action.payload
        const exists = state.environments.some((p) => p.id === saved.id)
        if (exists) {
          state.environments = state.environments.map((p) => (p.id === saved.id ? saved : p))
        } else {
          state.environments = [...state.environments.map((p) => ({ ...p, isActive: false })), saved]
        }
      })
  },
})

export const {
  setCloudCollections,
  renameCloudFolder,
  removeCloudFolder,
  removeCloudRequest,
  setCloudEnvironments,
  activateCloudEnvironment,
  removeCloudEnvironment,
} = apiClientSlice.actions
export const apiClientReducer = apiClientSlice.reducer

rootReducer.inject(apiClientSlice)

declare module '@/core/store/store' {
  export interface LazyLoadedSlices {
    apiClient: ApiClientCloudState
  }
}
