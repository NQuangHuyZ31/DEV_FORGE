import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { CloudStorageProvider } from '@/core/types/integration'
import type { SavedCloudImageItem } from '../services/cloudStorageApi'
import { bulkDeleteCloudImages, deleteCloudImage, fetchCloudImages } from './cloudGalleryThunks'

export interface CloudGalleryState {
  images: SavedCloudImageItem[]
  filterProvider: 'all' | CloudStorageProvider
  loading: boolean
  bulkDeleting: boolean
  selectMode: boolean
  selectedIds: number[]
  error: string | null
}

const initialState: CloudGalleryState = {
  images: [],
  filterProvider: 'all',
  loading: false,
  bulkDeleting: false,
  selectMode: false,
  selectedIds: [],
  error: null,
}

export const cloudGallerySlice = createSlice({
  name: 'cloudGallery',
  initialState,
  reducers: {
    setFilterProvider(state, action: PayloadAction<'all' | CloudStorageProvider>) {
      state.filterProvider = action.payload
    },
    toggleSelectMode(state) {
      state.selectMode = !state.selectMode
      state.selectedIds = []
    },
    toggleSelectedId(state, action: PayloadAction<number>) {
      const id = action.payload
      if (state.selectedIds.includes(id)) {
        state.selectedIds = state.selectedIds.filter((x) => x !== id)
      } else {
        state.selectedIds.push(id)
      }
    },
    setSelectedIds(state, action: PayloadAction<number[]>) {
      state.selectedIds = action.payload
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCloudImages.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchCloudImages.fulfilled, (state, action) => {
        state.loading = false
        state.images = action.payload
      })
      .addCase(fetchCloudImages.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload ?? null
      })
      .addCase(deleteCloudImage.fulfilled, (state, action) => {
        state.images = state.images.filter((img) => img.id !== action.payload)
        state.selectedIds = state.selectedIds.filter((id) => id !== action.payload)
      })
      .addCase(bulkDeleteCloudImages.pending, (state) => {
        state.bulkDeleting = true
      })
      .addCase(bulkDeleteCloudImages.fulfilled, (state, action) => {
        state.bulkDeleting = false
        const removed = new Set(action.payload.ids)
        state.images = state.images.filter((img) => !removed.has(img.id))
        state.selectedIds = []
        state.selectMode = false
      })
      .addCase(bulkDeleteCloudImages.rejected, (state) => {
        state.bulkDeleting = false
      })
  },
})

export const { setFilterProvider, toggleSelectMode, toggleSelectedId, setSelectedIds } = cloudGallerySlice.actions
export const cloudGalleryReducer = cloudGallerySlice.reducer

import { rootReducer } from '@/core/store/store'
rootReducer.inject(cloudGallerySlice)

declare module '@/core/store/store' {
  export interface LazyLoadedSlices {
    cloudGallery: CloudGalleryState
  }
}
