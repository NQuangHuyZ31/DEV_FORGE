import { createAsyncThunk } from '@reduxjs/toolkit'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import type { HttpRequest } from '@/core/types/http'
import { collectionApi } from '../services/collectionApi'
import { environmentApi } from '../services/environmentApi'
import type { ApiCollectionStore, ApiEnvVar, ApiEnvironmentProfile, ApiFolder, SavedApiRequest } from '../types/apiClient'

export const fetchCollectionsStore = createAsyncThunk<
  ApiCollectionStore,
  void,
  { rejectValue: string }
>('apiClient/fetchCollections', async (_, { rejectWithValue }) => {
  try {
    return await collectionApi.getStore()
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to load collections'))
  }
})

export const createCollectionFolder = createAsyncThunk<
  ApiFolder,
  { name: string; parentId: number | null },
  { rejectValue: string }
>('apiClient/createFolder', async ({ name, parentId }, { rejectWithValue }) => {
  try {
    return await collectionApi.createFolder(name, parentId)
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to create folder'))
  }
})

export const saveCollectionRequest = createAsyncThunk<
  SavedApiRequest,
  { id?: number; folderId: number; name: string; request: HttpRequest },
  { rejectValue: string }
>('apiClient/saveRequest', async (payload, { rejectWithValue }) => {
  try {
    return await collectionApi.saveRequest(payload)
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to save request'))
  }
})

export const fetchEnvironmentsList = createAsyncThunk<
  ApiEnvironmentProfile[],
  void,
  { rejectValue: string }
>('apiClient/fetchEnvironments', async (_, { rejectWithValue }) => {
  try {
    return await environmentApi.list()
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to load environments'))
  }
})

export const saveEnvironmentProfile = createAsyncThunk<
  ApiEnvironmentProfile,
  { id?: number; name: string; variables: ApiEnvVar[]; isActive?: boolean },
  { rejectValue: string }
>('apiClient/saveEnvironment', async (payload, { rejectWithValue }) => {
  try {
    return await environmentApi.save(payload)
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to save environment'))
  }
})
