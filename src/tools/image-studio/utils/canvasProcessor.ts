import type { CompressOptions, EditorFilterOptions } from '../types/imageStudio'
import { CROP_RATIOS, FORMAT_OPTIONS } from '../configs/imagePresets'
import { applySharpenConvolution, applyVignette, buildCanvasFilterString } from './imageEffects'
import { clipCanvasByShape, drawAlignedImage } from './imageShapeMask'

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB']
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  return `${(bytes / 1024 ** idx).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Failed to decode image'))
    img.src = src
  })
}

export function canvasToBlobAsync(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Canvas export failed'))),
      mime,
      mime === 'image/png' ? undefined : Math.min(1, Math.max(0.05, quality / 100)),
    )
  })
}

export function replaceFileExt(filename: string, format: CompressOptions['format']): string {
  const ext = FORMAT_OPTIONS.find((f) => f.value === format)?.ext ?? 'webp'
  const base = filename.replace(/\.[^.]+$/, '') || 'image'
  return `${base}.${ext}`
}

export async function compressAndResizeImage(
  src: string,
  opts: CompressOptions,
): Promise<{ blob: Blob; width: number; height: number }> {
  const img = await loadImageElement(src)
  const targetW = opts.width && opts.width > 0 ? opts.width : img.naturalWidth
  const targetH = opts.height && opts.height > 0 ? opts.height : img.naturalHeight
  const canvas = document.createElement('canvas')
  canvas.width = targetW
  canvas.height = targetH
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, targetW, targetH)
  const blob = await canvasToBlobAsync(canvas, opts.format, opts.quality)
  return { blob, width: targetW, height: targetH }
}

export async function renderEditedImage(
  src: string,
  opts: EditorFilterOptions,
  format: CompressOptions['format'] = 'image/png',
  quality = 92,
): Promise<{ blob: Blob; width: number; height: number; dataUrl: string }> {
  const img = await loadImageElement(src)
  const isSquareShape = opts.shape === 'circle' || opts.shape === 'square' || opts.shape === 'diamond'
  const ratioDef = isSquareShape ? 1 : (CROP_RATIOS.find((r) => r.value === opts.cropRatio)?.ratio ?? null)
  let sx = 0
  let sy = 0
  let sw = img.naturalWidth
  let sh = img.naturalHeight
  if (ratioDef && sw / sh !== ratioDef) {
    if (sw / sh > ratioDef) {
      sw = Math.round(sh * ratioDef)
      sx = Math.round((img.naturalWidth - sw) / 2)
    } else {
      sh = Math.round(sw / ratioDef)
      sy = Math.round((img.naturalHeight - sh) / 2)
    }
  }
  const rotated = Math.abs(opts.rotate) % 180 === 90
  const baseW = rotated ? sh : sw
  const baseH = rotated ? sw : sh
  const scaleFactor = opts.targetWidth > 0 ? Math.min(4096, opts.targetWidth) / Math.max(1, baseW) : 1
  const outW = Math.max(1, Math.min(4096, Math.round(baseW * scaleFactor)))
  const outH = Math.max(1, Math.min(4096, Math.round(baseH * scaleFactor)))
  const canvas = document.createElement('canvas')
  canvas.width = outW
  canvas.height = outH
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  ctx.save()
  clipCanvasByShape(ctx, canvas.width, canvas.height, opts.shape)
  ctx.save()
  ctx.filter = buildCanvasFilterString(opts)
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.rotate((opts.rotate * Math.PI) / 180)
  ctx.scale(opts.flipH ? -1 : 1, opts.flipV ? -1 : 1)
  drawAlignedImage(ctx, img, sx, sy, sw, sh, sw * scaleFactor, sh * scaleFactor, opts.zoom, opts.offsetX, opts.offsetY)
  ctx.restore()
  ctx.filter = 'none'
  applySharpenConvolution(ctx, canvas.width, canvas.height, opts.sharpen)
  applyVignette(ctx, canvas.width, canvas.height, opts.vignette)

  if (opts.watermarkText.trim()) {
    const fontSize = Math.max(16, Math.round(canvas.width / 24))
    ctx.font = `600 ${fontSize}px sans-serif`
    ctx.globalAlpha = opts.watermarkOpacity / 100
    ctx.fillStyle = opts.watermarkColor
    const pad = Math.round(fontSize * 0.8)
    const isRight = opts.watermarkPosition.includes('right')
    const isBottom = opts.watermarkPosition.includes('bottom')
    const isCenter = opts.watermarkPosition === 'center'
    ctx.textAlign = isCenter ? 'center' : isRight ? 'right' : 'left'
    ctx.textBaseline = isCenter ? 'middle' : isBottom ? 'bottom' : 'top'
    const wx = isCenter ? canvas.width / 2 : isRight ? canvas.width - pad : pad
    const wy = isCenter ? canvas.height / 2 : isBottom ? canvas.height - pad : pad
    ctx.fillText(opts.watermarkText, wx, wy)
  }
  ctx.restore()

  const blob = await canvasToBlobAsync(canvas, format, quality)
  return { blob, width: canvas.width, height: canvas.height, dataUrl: canvas.toDataURL(format) }
}
