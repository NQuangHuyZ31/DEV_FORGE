import { createSlice, type WithSlice } from '@reduxjs/toolkit'
import { rootReducer, type RootState } from '@/core/store/store'
import type { AiConnectionItem, AiProviderCatalogItem } from '../types/ai'
import { deleteAiConnectionThunk, fetchAiDataThunk, saveAiConnectionThunk, setDefaultAiThunk, toggleAiConnectionThunk } from './aiThunks'

interface AiHubState {
  providers: AiProviderCatalogItem[]
  connections: AiConnectionItem[]
  loading: boolean
  error: string | null
}

const initialState: AiHubState = {
  providers: [],
  connections: [],
  loading: false,
  error: null,
}

export const aiSlice = createSlice({
  name: 'aiHub',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAiDataThunk.pending, (state) => { state.loading = true; state.error = null })
      .addCase(fetchAiDataThunk.fulfilled, (state, action) => {
        state.loading = false
        state.providers = action.payload.providers
        state.connections = action.payload.connections
      })
      .addCase(fetchAiDataThunk.rejected, (state, action) => {
        state.loading = false
        state.error = (action.payload as string) ?? 'Error'
      })
      .addCase(saveAiConnectionThunk.fulfilled, (state, action) => {
        state.connections = action.payload
      })
      .addCase(setDefaultAiThunk.fulfilled, (state, action) => {
        state.connections = action.payload
      })
      .addCase(toggleAiConnectionThunk.fulfilled, (state, action) => {
        state.connections = state.connections.map((c) => (c.id === action.payload.id ? action.payload : c))
      })
      .addCase(deleteAiConnectionThunk.fulfilled, (state, action) => {
        state.connections = state.connections.filter((c) => c.id !== action.payload)
      })
  },
})

export const injectedAiSlice = aiSlice.injectInto(rootReducer)
export const selectAiHub = (state: RootState): AiHubState => state.aiHub ?? initialState

declare module '@/core/store/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof aiSlice> {}
}
