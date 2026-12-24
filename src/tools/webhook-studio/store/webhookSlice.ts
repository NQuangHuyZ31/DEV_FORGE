import { createSlice, type PayloadAction, type WithSlice } from '@reduxjs/toolkit'
import { rootReducer, type RootState } from '@/core/store/store'
import type { WebhookEndpointItem, WebhookRequestItem } from '../types/webhook'
import {
  clearRequestsThunk,
  createEndpointThunk,
  deleteEndpointThunk,
  fetchEndpointsThunk,
  fetchRequestsThunk,
  rotateEndpointThunk,
  updateMockThunk,
} from './webhookThunks'

interface WebhookStudioState {
  endpoints: WebhookEndpointItem[]
  selectedEndpointId: number | null
  requests: WebhookRequestItem[]
  selectedRequestId: number | null
  loadingEndpoints: boolean
  loadingRequests: boolean
  autoRefresh: boolean
  error: string | null
}

const initialState: WebhookStudioState = {
  endpoints: [],
  selectedEndpointId: null,
  requests: [],
  selectedRequestId: null,
  loadingEndpoints: false,
  loadingRequests: false,
  autoRefresh: true,
  error: null,
}

export const webhookSlice = createSlice({
  name: 'webhookStudio',
  initialState,
  reducers: {
    selectEndpoint(state, action: PayloadAction<number | null>) {
      state.selectedEndpointId = action.payload
      state.selectedRequestId = null
      state.requests = []
    },
    selectRequest(state, action: PayloadAction<number | null>) {
      state.selectedRequestId = action.payload
    },
    setAutoRefresh(state, action: PayloadAction<boolean>) {
      state.autoRefresh = action.payload
    },
    resetWebhookState() {
      return initialState
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchEndpointsThunk.pending, (state) => { state.loadingEndpoints = true; state.error = null })
      .addCase(fetchEndpointsThunk.fulfilled, (state, action) => {
        state.loadingEndpoints = false
        state.endpoints = action.payload
        if (!state.selectedEndpointId || !action.payload.some((e) => e.id === state.selectedEndpointId)) {
          state.selectedEndpointId = action.payload[0]?.id ?? null
        }
      })
      .addCase(fetchEndpointsThunk.rejected, (state, action) => {
        state.loadingEndpoints = false
        state.error = (action.payload as string) ?? 'Error'
      })
      .addCase(createEndpointThunk.fulfilled, (state, action) => {
        state.endpoints.unshift(action.payload)
        state.selectedEndpointId = action.payload.id
        state.requests = []
        state.selectedRequestId = null
      })
      .addCase(updateMockThunk.fulfilled, (state, action) => {
        state.endpoints = state.endpoints.map((e) => (e.id === action.payload.id ? action.payload : e))
      })
      .addCase(rotateEndpointThunk.fulfilled, (state, action) => {
        state.endpoints = state.endpoints.map((e) => (e.id === action.payload.id ? action.payload : e))
      })
      .addCase(deleteEndpointThunk.fulfilled, (state, action) => {
        state.endpoints = state.endpoints.filter((e) => e.id !== action.payload)
        if (state.selectedEndpointId === action.payload) {
          state.selectedEndpointId = state.endpoints[0]?.id ?? null
          state.requests = []
          state.selectedRequestId = null
        }
      })
      .addCase(fetchRequestsThunk.pending, (state) => { state.loadingRequests = true })
      .addCase(fetchRequestsThunk.fulfilled, (state, action) => {
        state.loadingRequests = false
        state.requests = action.payload
        if (!state.selectedRequestId || !action.payload.some((r) => r.id === state.selectedRequestId)) {
          state.selectedRequestId = action.payload[0]?.id ?? null
        }
      })
      .addCase(fetchRequestsThunk.rejected, (state) => { state.loadingRequests = false })
      .addCase(clearRequestsThunk.fulfilled, (state) => {
        state.requests = []
        state.selectedRequestId = null
      })
  },
})

export const { selectEndpoint, selectRequest, setAutoRefresh, resetWebhookState } = webhookSlice.actions

export const injectedWebhookSlice = webhookSlice.injectInto(rootReducer)

export const selectWebhookStudio = (state: RootState): WebhookStudioState => state.webhookStudio ?? initialState

declare module '@/core/store/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof webhookSlice> {}
}
