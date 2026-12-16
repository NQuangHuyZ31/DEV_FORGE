import type { CropAspectRatio, FrameStyle, ImageOutputFormat, ImageShapeMask } from '../types/imageStudio'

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

export const BANNER_SIZE_PRESETS = [
  { label: 'OG Cover (1200×630)', width: 1200, height: 630 },
  { label: 'Square Post (1080×1080)', width: 1080, height: 1080 },
  { label: 'HD Banner (1920×1080)', width: 1920, height: 1080 },
  { label: 'Placeholder (800×400)', width: 800, height: 400 },
]
