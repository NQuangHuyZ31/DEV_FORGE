export type VideoOutputMime = 'video/webm;codecs=vp9,opus' | 'video/webm;codecs=vp8,opus' | 'video/webm' | 'video/mp4'

export type VideoFrameFormat = 'image/png' | 'image/webp' | 'image/jpeg'

export type VideoAspectPreset = 'original' | '16:9' | '9:16' | '1:1' | '4:5'

export interface VideoMetadata {
  name: string
  size: number
  type: string
  width: number
  height: number
  duration: number
}

export interface VideoFilterState {
  brightness: number
  contrast: number
  saturation: number
  grayscale: number
  blur: number
  rotate: 0 | 90 | 180 | 270
  flipH: boolean
  flipV: boolean
  aspect: VideoAspectPreset
}

export interface VideoExportOptions {
  startTime: number
  endTime: number
  maxHeight: number | null
  videoBitsPerSecond: number
  playbackRate: number
  mute: boolean
  filters?: VideoFilterState
  onProgress?: (percent: number) => void
  signal?: AbortSignal
}

export interface VideoExportResult {
  blob: Blob
  url: string
  extension: 'webm' | 'mp4'
  mimeType: string
  size: number
  width: number
  height: number
}

export type GifPlaybackMode = 'normal' | 'reverse' | 'boomerang'
export type GifEngine = 'fast' | 'hq'
export type GifTransition = 'none' | 'fade' | 'whip' | 'pull' | 'spin' | 'flash' | 'glitch'

export interface GifExportConfig {
  startTime: number
  endTime: number
  fps: number
  width: number
  speed: number
  playbackMode: GifPlaybackMode
  maxColors: 64 | 128 | 256
  loop: boolean
  aspect: VideoAspectPreset
  engine: GifEngine
  captionTop?: string
  captionBottom?: string
  onProgress?: (pct: number) => void
  onStatus?: (status: string) => void
  signal?: AbortSignal
}
