import type { VideoAspectPreset, VideoFilterState, VideoFrameFormat } from '../types/video'

export const DEFAULT_VIDEO_FILTERS: VideoFilterState = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  grayscale: 0,
  blur: 0,
  rotate: 0,
  flipH: false,
  flipV: false,
  aspect: 'original',
}

export const RESOLUTION_OPTIONS: Array<{ value: string; labelKey: string; maxHeight: number | null }> = [
  { value: 'original', labelKey: 'videoStudio.resOriginal', maxHeight: null },
  { value: '1080', labelKey: 'videoStudio.res1080', maxHeight: 1080 },
  { value: '720', labelKey: 'videoStudio.res720', maxHeight: 720 },
  { value: '480', labelKey: 'videoStudio.res480', maxHeight: 480 },
  { value: '360', labelKey: 'videoStudio.res360', maxHeight: 360 },
]

export const BITRATE_OPTIONS: Array<{ value: number; labelKey: string }> = [
  { value: 8_000_000, labelKey: 'videoStudio.bitrateHigh' },
  { value: 4_000_000, labelKey: 'videoStudio.bitrateBalanced' },
  { value: 2_000_000, labelKey: 'videoStudio.bitrateCompact' },
  { value: 1_000_000, labelKey: 'videoStudio.bitrateLow' },
]

export const SPEED_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 0.5, label: '0.5x' },
  { value: 0.75, label: '0.75x' },
  { value: 1, label: '1x' },
  { value: 1.25, label: '1.25x' },
  { value: 1.5, label: '1.5x' },
  { value: 2, label: '2x' },
]

export const FRAME_FORMAT_OPTIONS: Array<{ value: VideoFrameFormat; label: string; ext: string }> = [
  { value: 'image/png', label: 'PNG', ext: 'png' },
  { value: 'image/webp', label: 'WebP', ext: 'webp' },
  { value: 'image/jpeg', label: 'JPEG', ext: 'jpg' },
]

export const ASPECT_OPTIONS: Array<{ value: VideoAspectPreset; labelKey: string; ratio: number | null }> = [
  { value: 'original', labelKey: 'videoStudio.aspectOriginal', ratio: null },
  { value: '16:9', labelKey: 'videoStudio.aspect16x9', ratio: 16 / 9 },
  { value: '9:16', labelKey: 'videoStudio.aspect9x16', ratio: 9 / 16 },
  { value: '1:1', labelKey: 'videoStudio.aspect1x1', ratio: 1 },
  { value: '4:5', labelKey: 'videoStudio.aspect4x5', ratio: 4 / 5 },
]

export const CONTACT_SHEET_GRIDS: Array<{ value: string; cols: number; rows: number; labelKey: string }> = [
  { value: '2x2', cols: 2, rows: 2, labelKey: 'videoStudio.grid2x2' },
  { value: '3x3', cols: 3, rows: 3, labelKey: 'videoStudio.grid3x3' },
  { value: '4x4', cols: 4, rows: 4, labelKey: 'videoStudio.grid4x4' },
]

export const PREFERRED_MIME_TYPES = [
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
  'video/mp4',
] as const

export const MAX_VIDEO_FILE_BYTES = 500 * 1024 * 1024 // 500 MB
export const MAX_CANVAS_SIDE = 4096
export const ALLOWED_VIDEO_EXTENSIONS = /\.(mp4|webm|mov|m4v|ogv|ogg|mkv)$/i

export interface VideoFilterPresetDef {
  id: string
  labelKey: string
  values: Pick<VideoFilterState, 'brightness' | 'contrast' | 'saturation' | 'grayscale' | 'blur'>
}

export const VIDEO_FILTER_PRESETS: VideoFilterPresetDef[] = [
  { id: 'none', labelKey: 'videoStudio.presetNone', values: { brightness: 100, contrast: 100, saturation: 100, grayscale: 0, blur: 0 } },
  { id: 'vivid', labelKey: 'videoStudio.presetVivid', values: { brightness: 108, contrast: 120, saturation: 145, grayscale: 0, blur: 0 } },
  { id: 'bw', labelKey: 'videoStudio.presetBw', values: { brightness: 102, contrast: 125, saturation: 0, grayscale: 100, blur: 0 } },
  { id: 'cinematic', labelKey: 'videoStudio.presetCinematic', values: { brightness: 94, contrast: 128, saturation: 82, grayscale: 10, blur: 0 } },
  { id: 'bright', labelKey: 'videoStudio.presetBright', values: { brightness: 125, contrast: 108, saturation: 112, grayscale: 0, blur: 0 } },
  { id: 'vintage', labelKey: 'videoStudio.presetVintage', values: { brightness: 98, contrast: 92, saturation: 65, grayscale: 30, blur: 0 } },
  { id: 'soft', labelKey: 'videoStudio.presetSoft', values: { brightness: 108, contrast: 95, saturation: 95, grayscale: 0, blur: 2 } },
]
