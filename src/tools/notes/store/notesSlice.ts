import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { rootReducer } from '@/core/store/store'
import type { NotesStore } from '../types/notes'
import { createNoteFolder, fetchNotesStore, saveCloudNote } from './notesThunks'

export interface NotesCloudState {
  store: NotesStore
  loading: boolean
  error: string | null
}

const initialState: NotesCloudState = {
  store: { folders: [], notes: [] },
  loading: false,
  error: null,
}

export const notesSlice = createSlice({
  name: 'notes',
  initialState,
  reducers: {
    renameCloudNoteFolder(state, action: PayloadAction<{ folderId: string; name: string }>) {
      state.store.folders = state.store.folders.map((f) =>
        f.id === action.payload.folderId ? { ...f, name: action.payload.name } : f,
      )
    },
    removeCloudNoteFolder(state, action: PayloadAction<{ folderId: string; fallbackId: string }>) {
      const { folderId, fallbackId } = action.payload
      state.store.folders = state.store.folders.filter((f) => f.id !== folderId)
      state.store.notes = state.store.notes.map((n) => (n.folderId === folderId ? { ...n, folderId: fallbackId } : n))
    },
    removeCloudNote(state, action: PayloadAction<string>) {
      state.store.notes = state.store.notes.filter((n) => n.id !== action.payload)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotesStore.pending, (state) => { state.loading = true; state.error = null })
      .addCase(fetchNotesStore.fulfilled, (state, action) => { state.loading = false; state.store = action.payload })
      .addCase(fetchNotesStore.rejected, (state, action) => { state.loading = false; state.error = action.payload ?? null })
      .addCase(createNoteFolder.fulfilled, (state, action) => {
        state.store.folders.push(action.payload)
      })
      .addCase(saveCloudNote.fulfilled, (state, action) => {
        const saved = action.payload
        const exists = state.store.notes.some((n) => n.id === saved.id)
        state.store.notes = exists
          ? state.store.notes.map((n) => (n.id === saved.id ? saved : n))
          : [saved, ...state.store.notes]
      })
  },
})

export const { renameCloudNoteFolder, removeCloudNoteFolder, removeCloudNote } = notesSlice.actions
export const notesReducer = notesSlice.reducer

rootReducer.inject(notesSlice)

declare module '@/core/store/store' {
  export interface LazyLoadedSlices {
    notes: NotesCloudState
  }
}
