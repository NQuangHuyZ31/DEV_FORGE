import { createSlice } from '@reduxjs/toolkit'
import type { IntegrationConnection, PinnedIntegrationResource } from '@/core/types/integration'
import { fetchIntegrationStatus } from './integrationThunks'

export interface IntegrationState {
  connections: IntegrationConnection[]
  pinnedResources: PinnedIntegrationResource[]
  loading: boolean
  error: string | null
}

const initialState: IntegrationState = {
  connections: [],
  pinnedResources: [],
  loading: false,
  error: null,
}

export const integrationSlice = createSlice({
  name: 'integrations',
  initialState,
  reducers: {
    clearIntegrations(state) {
      state.connections = []
      state.pinnedResources = []
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchIntegrationStatus.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchIntegrationStatus.fulfilled, (state, action) => {
        state.loading = false
        state.connections = action.payload.connections ?? []
        state.pinnedResources = action.payload.pinned_resources ?? []
      })
      .addCase(fetchIntegrationStatus.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload ?? action.error.message ?? 'Failed to load integration status'
      })
  },
})

export const { clearIntegrations } = integrationSlice.actions
export const integrationReducer = integrationSlice.reducer
