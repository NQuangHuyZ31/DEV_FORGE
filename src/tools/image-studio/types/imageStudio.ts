export type ImageOutputFormat = 'image/webp' | 'image/png' | 'image/jpeg'

export type CropAspectRatio = 'original' | '1:1' | '16:9' | '4:3' | '9:16' | '1200:630'

export type FrameStyle = 'none' | 'macos' | 'browser' | 'phone' | 'polaroid' | 'custom'

export type ImageShapeMask = 'none' | 'square' | 'rounded' | 'circle' | 'ellipse' | 'diamond'

export type ImageEffectPresetId = 'none' | 'vivid' | 'warm' | 'cyber' | 'noir' | 'vintage' | 'dreamy'

export type WatermarkPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'center'

export interface LoadedImageInfo {
  name: string
  size: number
  type: string
  width: number
  height: number
  objectUrl: string
}

export interface CompressOptions {
  format: ImageOutputFormat
  quality: number
  width?: number
  height?: number
}

export interface CompressedResult {
  id: string
  name: string
  originalSize: number
  outputSize: number
  width: number
  height: number
  blob: Blob
  previewUrl: string
}

export interface EditorFilterOptions {
  rotate: number
  flipH: boolean
  flipV: boolean
  cropRatio: CropAspectRatio
  shape: ImageShapeMask
  targetWidth: number
  zoom: number
  offsetX: number
  offsetY: number
  effectPreset: ImageEffectPresetId
  brightness: number
  contrast: number
  saturate: number
  grayscale: number
  sepia: number
  hueRotate: number
  blur: number
  sharpen: number
  vignette: number
  watermarkText: string
  watermarkPosition: WatermarkPosition
  watermarkOpacity: number
  watermarkColor: string
}

export interface FrameRenderOptions {
  style: FrameStyle
  padding: number
  radius: number
  shadow: boolean
  background: string
  title: string
  caption: string
  customFrameUrl?: string
  removeCenterWhite?: boolean
  whiteTolerance?: number
  zoom?: number
  offsetX?: number
  offsetY?: number
}

export interface BannerCreateOptions {
  width: number
  height: number
  background: string
  badge: string
  title: string
  subtitle: string
  textColor: string
}
