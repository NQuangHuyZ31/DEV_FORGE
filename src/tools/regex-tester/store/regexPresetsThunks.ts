import { createAsyncThunk } from '@reduxjs/toolkit'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import type { RegexPreset } from '../configs/regexPresets'
import { regexPresetApi } from '../services/regexPresetApi'

export const fetchRegexPresets = createAsyncThunk<
  RegexPreset[],
  void,
  { rejectValue: string }
>('regexPresets/fetch', async (_, { rejectWithValue }) => {
  try {
    return await regexPresetApi.list()
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to load presets'))
  }
})

export const saveCloudRegexPreset = createAsyncThunk<
  RegexPreset,
  Omit<RegexPreset, 'id' | 'isCustom'> & { id?: number },
  { rejectValue: string }
>('regexPresets/save', async (payload, { rejectWithValue }) => {
  try {
    return await regexPresetApi.save(payload)
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to save preset'))
  }
})
