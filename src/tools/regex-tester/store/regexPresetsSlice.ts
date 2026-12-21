import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { rootReducer } from '@/core/store/store'
import type { RegexPreset } from '../configs/regexPresets'
import { fetchRegexPresets, saveCloudRegexPreset } from './regexPresetsThunks'

export interface RegexPresetsCloudState {
  presets: RegexPreset[]
  loading: boolean
  error: string | null
}

const initialState: RegexPresetsCloudState = {
  presets: [],
  loading: false,
  error: null,
}

export const regexPresetsSlice = createSlice({
  name: 'regexPresets',
  initialState,
  reducers: {
    removeCloudRegexPreset(state, action: PayloadAction<string>) {
      state.presets = state.presets.filter((p) => p.id !== action.payload)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRegexPresets.pending, (state) => { state.loading = true; state.error = null })
      .addCase(fetchRegexPresets.fulfilled, (state, action) => { state.loading = false; state.presets = action.payload })
      .addCase(fetchRegexPresets.rejected, (state, action) => { state.loading = false; state.error = action.payload ?? null })
      .addCase(saveCloudRegexPreset.fulfilled, (state, action) => {
        const saved = action.payload
        const exists = state.presets.some((p) => p.id === saved.id)
        state.presets = exists
          ? state.presets.map((p) => (p.id === saved.id ? saved : p))
          : [saved, ...state.presets]
      })
  },
})

export const { removeCloudRegexPreset } = regexPresetsSlice.actions
export const regexPresetsReducer = regexPresetsSlice.reducer

rootReducer.inject(regexPresetsSlice)

declare module '@/core/store/store' {
  export interface LazyLoadedSlices {
    regexPresets: RegexPresetsCloudState
  }
}
