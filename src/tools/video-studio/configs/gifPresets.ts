import type { GifEngine, GifPlaybackMode } from '../types/video'

export const GIF_FPS_OPTIONS = [5, 8, 10, 12, 15].map((v) => ({ value: v, label: `${v} FPS` }))
export const GIF_WIDTH_OPTIONS = [320, 480, 640, 800].map((v) => ({ value: v, label: `${v}px` }))

export const GIF_COLOR_OPTIONS: Array<{ value: 64 | 128 | 256; labelKey: string }> = [
  { value: 256, labelKey: 'videoStudio.gifColors256' },
  { value: 128, labelKey: 'videoStudio.gifColors128' },
  { value: 64, labelKey: 'videoStudio.gifColors64' },
]

export const GIF_MODE_OPTIONS: Array<{ value: GifPlaybackMode; labelKey: string }> = [
  { value: 'normal', labelKey: 'videoStudio.gifModeNormal' },
  { value: 'reverse', labelKey: 'videoStudio.gifModeReverse' },
  { value: 'boomerang', labelKey: 'videoStudio.gifModeBoomerang' },
]

export const GIF_SPEED_OPTIONS = [0.5, 1, 1.5, 2].map((v) => ({ value: v, label: `${v}x` }))

export const GIF_ENGINE_OPTIONS: Array<{ value: GifEngine; labelKey: string }> = [
  { value: 'fast', labelKey: 'videoStudio.gifEngineFast' },
  { value: 'hq', labelKey: 'videoStudio.gifEngineHq' },
]
