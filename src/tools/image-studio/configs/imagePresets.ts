import type { CropAspectRatio, EditorFilterOptions, FrameStyle, ImageEffectPresetId, ImageOutputFormat, ImageShapeMask } from '../types/imageStudio'

export const FORMAT_OPTIONS: Array<{ value: ImageOutputFormat; label: string; ext: string }> = [
  { value: 'image/webp', label: 'WebP (Smallest)', ext: 'webp' },
  { value: 'image/png', label: 'PNG (Lossless)', ext: 'png' },
  { value: 'image/jpeg', label: 'JPEG (Photo)', ext: 'jpg' },
]

export const WIDTH_PRESETS = [
  { label: 'Original', value: 0 },
  { label: '1920px', value: 1920 },
  { label: '1280px', value: 1280 },
  { label: '800px', value: 800 },
  { label: '512px', value: 512 },
]

export const CROP_RATIOS: Array<{ value: CropAspectRatio; label: string; ratio: number | null }> = [
  { value: 'original', label: 'Original', ratio: null },
  { value: '1:1', label: '1:1 Square', ratio: 1 },
  { value: '16:9', label: '16:9 Wide', ratio: 16 / 9 },
  { value: '4:3', label: '4:3 Classic', ratio: 4 / 3 },
  { value: '9:16', label: '9:16 Story', ratio: 9 / 16 },
  { value: '1200:630', label: 'OG (1200×630)', ratio: 1200 / 630 },
]

export const SHAPE_MASK_OPTIONS: Array<{ value: ImageShapeMask; label: string }> = [
  { value: 'none', label: 'Rectangle' },
  { value: 'square', label: 'Square (1:1)' },
  { value: 'rounded', label: 'Rounded Square' },
  { value: 'circle', label: 'Circle' },
  { value: 'ellipse', label: 'Ellipse' },
  { value: 'diamond', label: 'Diamond' },
]

export const FRAME_STYLE_OPTIONS: Array<{ value: FrameStyle; label: string }> = [
  { value: 'macos', label: 'macOS Window' },
  { value: 'browser', label: 'Browser Bar' },
  { value: 'phone', label: 'Mobile Phone' },
  { value: 'polaroid', label: 'Polaroid Card' },
  { value: 'custom', label: 'Custom Frame (Upload)' },
  { value: 'none', label: 'Gradient Padding Only' },
]

export const GRADIENT_PRESETS = [
  { label: 'Aurora', value: 'linear-gradient(135deg, #6366f1 0%, #06b6d4 100%)' },
  { label: 'Sunset', value: 'linear-gradient(135deg, #f97316 0%, #ec4899 100%)' },
  { label: 'Ocean', value: 'linear-gradient(135deg, #0284c7 0%, #2dd4bf 100%)' },
  { label: 'Midnight', value: 'linear-gradient(135deg, #0f172a 0%, #312e81 100%)' },
  { label: 'Cotton', value: 'linear-gradient(135deg, #f472b6 0%, #a855f7 100%)' },
  { label: 'Clean White', value: '#f8fafc' },
]

export const FAVICON_SIZES = [16, 32, 48, 64, 180, 192, 512]

export const UPSCALE_PRESETS = [
  { label: 'Original', value: 0 },
  { label: '1080p', value: 1920 },
  { label: '2K', value: 2560 },
  { label: '4K', value: 3840 },
]

export const IMAGE_EFFECT_PRESETS: Array<{
  id: ImageEffectPresetId
  label: string
  patch: Partial<EditorFilterOptions>
}> = [
  { id: 'none', label: 'Original', patch: { brightness: 100, contrast: 100, saturate: 100, grayscale: 0, sepia: 0, hueRotate: 0, blur: 0, sharpen: 0, vignette: 0 } },
  { id: 'vivid', label: 'Vivid Pop', patch: { brightness: 105, contrast: 118, saturate: 135, grayscale: 0, sepia: 0, hueRotate: 0, blur: 0, sharpen: 30, vignette: 10 } },
  { id: 'warm', label: 'Warm Film', patch: { brightness: 104, contrast: 108, saturate: 112, grayscale: 0, sepia: 28, hueRotate: 0, blur: 0, sharpen: 15, vignette: 25 } },
  { id: 'cyber', label: 'Cool Cyber', patch: { brightness: 102, contrast: 125, saturate: 130, grayscale: 0, sepia: 0, hueRotate: 195, blur: 0, sharpen: 35, vignette: 30 } },
  { id: 'noir', label: 'B&W Noir', patch: { brightness: 98, contrast: 135, saturate: 100, grayscale: 100, sepia: 0, hueRotate: 0, blur: 0, sharpen: 25, vignette: 45 } },
  { id: 'vintage', label: 'Vintage Fade', patch: { brightness: 108, contrast: 90, saturate: 85, grayscale: 0, sepia: 45, hueRotate: 0, blur: 0, sharpen: 0, vignette: 35 } },
  { id: 'dreamy', label: 'Dreamy Glow', patch: { brightness: 112, contrast: 95, saturate: 118, grayscale: 0, sepia: 10, hueRotate: 0, blur: 1, sharpen: 0, vignette: 20 } },
]

export const INITIAL_EDITOR_OPTS: EditorFilterOptions = {
  rotate: 0, flipH: false, flipV: false, cropRatio: 'original', shape: 'none', targetWidth: 0,
  zoom: 100, offsetX: 0, offsetY: 0, effectPreset: 'none',
  brightness: 100, contrast: 100, saturate: 100, grayscale: 0, sepia: 0, hueRotate: 0, blur: 0,
  sharpen: 0, sharpenMode: 'photo', denoise: 'off', vignette: 0,
  watermarkText: '', watermarkPosition: 'bottom-right', watermarkOpacity: 70, watermarkColor: '#ffffff',
}

export const IDLE_PROCESS_STATE = { active: false, percent: 0, stage: '' } as const

export const CHECKERBOARD_BG_STYLE = {
  backgroundImage: 'linear-gradient(45deg, rgba(148,163,184,0.22) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.22) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,0.22) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,0.22) 75%)',
  backgroundSize: '16px 16px',
  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
} as const
