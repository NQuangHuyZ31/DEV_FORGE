import { createAsyncThunk } from '@reduxjs/toolkit'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import type { CloudStorageProvider } from '@/core/types/integration'
import { cloudStorageApi, type SavedCloudImageItem } from '../services/cloudStorageApi'

export const fetchCloudImages = createAsyncThunk<
  SavedCloudImageItem[],
  CloudStorageProvider | undefined,
  { rejectValue: string }
>('cloudGallery/fetchImages', async (provider, { rejectWithValue }) => {
  try {
    return await cloudStorageApi.listImages(provider)
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to load cloud images'))
  }
})

export const deleteCloudImage = createAsyncThunk<
  number,
  number,
  { rejectValue: string }
>('cloudGallery/deleteImage', async (id, { rejectWithValue }) => {
  try {
    await cloudStorageApi.deleteImage(id)
    return id
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to delete image'))
  }
})

export const bulkDeleteCloudImages = createAsyncThunk<
  { ids: number[]; deletedCount: number },
  number[],
  { rejectValue: string }
>('cloudGallery/bulkDelete', async (ids, { rejectWithValue }) => {
  try {
    const deletedCount = await cloudStorageApi.bulkDeleteImages(ids)
    return { ids, deletedCount }
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to delete selected images'))
  }
})
