import { createSlice, type PayloadAction, type WithSlice } from '@reduxjs/toolkit'
import { rootReducer, type RootState } from '@/core/store/store'
import { getJsonStorageItem, setStorageItem } from '@/core/utils/storage'
import type { SenderDraft, SentHistoryItem, WebhookEndpointItem, WebhookRequestItem } from '../types/webhook'
import {
  clearRequestsThunk,
  createEndpointThunk,
  deleteEndpointThunk,
  deleteRequestThunk,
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
  senderDraft: SenderDraft | null
  sentHistory: SentHistoryItem[]
  error: string | null
}

const SENT_HISTORY_KEY = 'devforge_webhook_sent_history_v1'

function loadStoredHistory(): SentHistoryItem[] {
  const loaded = getJsonStorageItem<unknown>(SENT_HISTORY_KEY, [])
  return Array.isArray(loaded) ? (loaded as SentHistoryItem[]).slice(0, 20) : []
}

const initialState: WebhookStudioState = {
  endpoints: [],
  selectedEndpointId: null,
  requests: [],
  selectedRequestId: null,
  loadingEndpoints: false,
  loadingRequests: false,
  autoRefresh: true,
  senderDraft: null,
  sentHistory: loadStoredHistory(),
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
    loadIntoSender(state, action: PayloadAction<SenderDraft>) {
      state.senderDraft = action.payload
    },
    clearSenderDraft(state) {
      state.senderDraft = null
    },
    addSentHistory(state, action: PayloadAction<SentHistoryItem>) {
      const item = { ...action.payload, responseBody: action.payload.responseBody.slice(0, 2048) }
      state.sentHistory = [item, ...state.sentHistory].slice(0, 20)
      setStorageItem(SENT_HISTORY_KEY, JSON.stringify(state.sentHistory))
    },
    clearSentHistory(state) {
      state.sentHistory = []
      setStorageItem(SENT_HISTORY_KEY, '[]')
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
      .addCase(clearRequestsThunk.fulfilled, (state) => { state.requests = []; state.selectedRequestId = null })
      .addCase(deleteRequestThunk.fulfilled, (state, action) => {
        state.requests = state.requests.filter((r) => r.id !== action.payload)
        if (state.selectedRequestId === action.payload) {
          state.selectedRequestId = state.requests[0]?.id ?? null
        }
      })
  },
})

export const { selectEndpoint, selectRequest, setAutoRefresh, loadIntoSender, clearSenderDraft, addSentHistory, clearSentHistory } =
  webhookSlice.actions

export const injectedWebhookSlice = webhookSlice.injectInto(rootReducer)
export const selectWebhookStudio = (state: RootState): WebhookStudioState => state.webhookStudio ?? initialState

declare module '@/core/store/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof webhookSlice> {}
}
