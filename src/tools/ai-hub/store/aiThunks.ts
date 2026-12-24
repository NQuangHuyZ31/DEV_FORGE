import { createAsyncThunk } from '@reduxjs/toolkit'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { aiApi } from '../services/aiApi'
import type { SaveAiConnectionPayload } from '../types/ai'

export const fetchAiDataThunk = createAsyncThunk(
  'aiHub/fetchData',
  async (_, { rejectWithValue }) => {
    try {
      const [providers, connections] = await Promise.all([aiApi.listProviders(), aiApi.listConnections()])
      return { providers, connections }
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, 'Failed to load AI settings'))
    }
  },
)

export const saveAiConnectionThunk = createAsyncThunk(
  'aiHub/saveConnection',
  async (payload: SaveAiConnectionPayload, { rejectWithValue }) => {
    try {
      await aiApi.saveConnection(payload)
      return await aiApi.listConnections()
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, 'Failed to save AI connection'))
    }
  },
)

export const setDefaultAiThunk = createAsyncThunk(
  'aiHub/setDefault',
  async (id: number, { rejectWithValue }) => {
    try {
      await aiApi.setDefault(id)
      return await aiApi.listConnections()
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, 'Failed to set default AI'))
    }
  },
)

export const toggleAiConnectionThunk = createAsyncThunk(
  'aiHub/toggleConnection',
  async ({ id, isActive }: { id: number; isActive: boolean }, { rejectWithValue }) => {
    try {
      return await aiApi.toggleActive(id, isActive)
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, 'Failed to toggle AI connection'))
    }
  },
)

export const deleteAiConnectionThunk = createAsyncThunk(
  'aiHub/deleteConnection',
  async (id: number, { rejectWithValue }) => {
    try {
      await aiApi.deleteConnection(id)
      return id
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, 'Failed to delete AI connection'))
    }
  },
)
