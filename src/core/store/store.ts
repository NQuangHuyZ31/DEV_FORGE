import { combineSlices, configureStore } from '@reduxjs/toolkit'
import { integrationSlice } from './integrationSlice'

// Augmented by tool slices via `declare module '@/core/store/store'`
// so Core never imports from src/tools/*.
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface LazyLoadedSlices {}

export const rootReducer = combineSlices(integrationSlice).withLazyLoadedSlices<LazyLoadedSlices>()

export function createAppStore() {
  return configureStore({
    reducer: rootReducer,
  })
}

export const store = createAppStore()

export type RootState = ReturnType<typeof rootReducer>
export type AppDispatch = typeof store.dispatch
