import { createAsyncThunk } from '@reduxjs/toolkit'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { webhookApi } from '../services/webhookApi'
import type { MockResponsePayload } from '../types/webhook'

export const fetchEndpointsThunk = createAsyncThunk(
  'webhookStudio/fetchEndpoints',
  async (_, { rejectWithValue }) => {
    try {
      return await webhookApi.listEndpoints()
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, 'Failed to load endpoints'))
    }
  },
)

export const createEndpointThunk = createAsyncThunk(
  'webhookStudio/createEndpoint',
  async (name: string, { rejectWithValue }) => {
    try {
      return await webhookApi.createEndpoint(name)
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, 'Failed to create endpoint'))
    }
  },
)

export const updateMockThunk = createAsyncThunk(
  'webhookStudio/updateMock',
  async (payload: MockResponsePayload, { rejectWithValue }) => {
    try {
      return await webhookApi.updateMock(payload)
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, 'Failed to update mock response'))
    }
  },
)

export const rotateEndpointThunk = createAsyncThunk(
  'webhookStudio/rotateEndpoint',
  async (endpointId: number, { rejectWithValue }) => {
    try {
      return await webhookApi.rotateToken(endpointId)
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, 'Failed to rotate URL'))
    }
  },
)

export const deleteEndpointThunk = createAsyncThunk(
  'webhookStudio/deleteEndpoint',
  async (endpointId: number, { rejectWithValue }) => {
    try {
      await webhookApi.deleteEndpoint(endpointId)
      return endpointId
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, 'Failed to delete endpoint'))
    }
  },
)

export const fetchRequestsThunk = createAsyncThunk(
  'webhookStudio/fetchRequests',
  async (endpointId: number, { rejectWithValue }) => {
    try {
      return await webhookApi.listRequests(endpointId)
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, 'Failed to load requests'))
    }
  },
)

export const clearRequestsThunk = createAsyncThunk(
  'webhookStudio/clearRequests',
  async (endpointId: number, { rejectWithValue }) => {
    try {
      await webhookApi.clearRequests(endpointId)
      return endpointId
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, 'Failed to clear requests'))
    }
  },
)

export const deleteRequestThunk = createAsyncThunk(
  'webhookStudio/deleteRequest',
  async ({ endpointId, requestId }: { endpointId: number; requestId: number }, { rejectWithValue }) => {
    try {
      await webhookApi.deleteRequest(endpointId, requestId)
      return requestId
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, 'Failed to delete request'))
    }
  },
)
