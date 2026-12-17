import type { CompressOptions, EditorFilterOptions } from '../types/imageStudio'
import { CROP_RATIOS, FORMAT_OPTIONS } from '../configs/imagePresets'
import { applyVignette, buildCanvasFilterString, drawWatermark } from './imageEffects'
import { clipCanvasByShape, drawAlignedImage } from './imageShapeMask'
import { runCanvasDenoise } from './denoiseRunner'
import { assertNotAborted, releaseCanvas } from './memoryHelpers'
import { resizeCanvasWithPica } from './picaProcessor'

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
  signal?: AbortSignal,
): Promise<{ blob: Blob; width: number; height: number }> {
  const img = await loadImageElement(src)
  assertNotAborted(signal)
  const targetW = opts.width && opts.width > 0 ? opts.width : img.naturalWidth
  const targetH = opts.height && opts.height > 0 ? opts.height : img.naturalHeight
  const canvas = document.createElement('canvas')
  canvas.width = targetW
  canvas.height = targetH
  try {
    const isUpscaling = targetW > img.naturalWidth || targetH > img.naturalHeight
    await resizeCanvasWithPica(img, canvas, { sharpenPct: targetW !== img.naturalWidth ? 15 : 0, isUpscaling, signal })
    assertNotAborted(signal)
    const blob = await canvasToBlobAsync(canvas, opts.format, opts.quality)
    return { blob, width: targetW, height: targetH }
  } finally {
    releaseCanvas(canvas)
  }
}

export async function renderEditedImage(
  src: string,
  opts: EditorFilterOptions,
  format: CompressOptions['format'] = 'image/png',
  quality = 92,
  options?: { previewMaxDim?: number; signal?: AbortSignal; onProgress?: (percent: number, stage: string) => void },
): Promise<{ blob: Blob; width: number; height: number; previewUrl: string }> {
  const report = options?.onProgress
  await Promise.resolve()
  assertNotAborted(options?.signal)
  report?.(15, 'Decoding image...')
  const img = await loadImageElement(src)
  assertNotAborted(options?.signal)
  const isSquareShape = opts.shape === 'circle' || opts.shape === 'square' || opts.shape === 'diamond'
  const ratioDef = isSquareShape ? 1 : (CROP_RATIOS.find((r) => r.value === opts.cropRatio)?.ratio ?? null)
  let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight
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
  const fullBaseW = rotated ? sh : sw
  const fullBaseH = rotated ? sw : sh
  const scale = opts.targetWidth > 0 ? Math.min(4096, opts.targetWidth) / Math.max(1, fullBaseW) : 1
  const fullW = Math.max(1, Math.min(4096, Math.round(fullBaseW * scale)))
  const fullH = Math.max(1, Math.min(4096, Math.round(fullBaseH * scale)))
  const maxDim = options?.previewMaxDim
  const previewRatio = maxDim && Math.max(fullW, fullH) > maxDim ? maxDim / Math.max(fullW, fullH) : 1
  const baseRatio = maxDim && Math.max(fullBaseW, fullBaseH) > maxDim ? maxDim / Math.max(fullBaseW, fullBaseH) : 1
  const baseW = Math.max(1, Math.round(fullBaseW * baseRatio))
  const baseH = Math.max(1, Math.round(fullBaseH * baseRatio))
  const outW = Math.max(1, Math.round(fullW * previewRatio))
  const outH = Math.max(1, Math.round(fullH * previewRatio))

  let baseCanvas: HTMLCanvasElement | null = null
  let resized: HTMLCanvasElement | null = null
  let outCanvas: HTMLCanvasElement | null = null
  try {
    baseCanvas = document.createElement('canvas')
    baseCanvas.width = baseW
    baseCanvas.height = baseH
    const bCtx = baseCanvas.getContext('2d')
    if (!bCtx) throw new Error('Canvas 2D context unavailable')
    bCtx.filter = buildCanvasFilterString(opts)
    bCtx.translate(baseW / 2, baseH / 2)
    bCtx.rotate((opts.rotate * Math.PI) / 180)
    bCtx.scale(opts.flipH ? -1 : 1, opts.flipV ? -1 : 1)
    const drawW = rotated ? baseH : baseW
    const drawH = rotated ? baseW : baseH
    drawAlignedImage(bCtx, img, sx, sy, sw, sh, drawW, drawH, opts.zoom, opts.offsetX, opts.offsetY)

    if (opts.denoise !== 'off') {
      report?.(40, 'Denoising image...')
      await runCanvasDenoise(baseCanvas, opts.denoise, options?.signal)
    }

    report?.(65, 'Upscaling & sharpening...')
    resized = document.createElement('canvas')
    resized.width = outW
    resized.height = outH
    const isUpscaling = outW > baseW * 1.2 || outH > baseH * 1.2
    if (outW !== baseW || outH !== baseH || opts.sharpen > 0) {
      await resizeCanvasWithPica(baseCanvas, resized, {
        sharpenPct: opts.sharpen,
        sharpenMode: opts.sharpenMode,
        isUpscaling,
        signal: options?.signal,
      })
    } else {
      resized.getContext('2d')?.drawImage(baseCanvas, 0, 0)
    }
    assertNotAborted(options?.signal)

    report?.(85, 'Applying effects...')
    outCanvas = document.createElement('canvas')
    outCanvas.width = outW
    outCanvas.height = outH
    const ctx = outCanvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context unavailable')
    ctx.save()
    clipCanvasByShape(ctx, outW, outH, opts.shape)
    ctx.drawImage(resized, 0, 0)
    applyVignette(ctx, outW, outH, opts.vignette)
    drawWatermark(ctx, outW, outH, opts)
    ctx.restore()
    report?.(100, 'Encoding output...')
    const blob = await canvasToBlobAsync(outCanvas, format, quality)
    return { blob, width: fullW, height: fullH, previewUrl: URL.createObjectURL(blob) }
  } finally {
    releaseCanvas(baseCanvas, resized, outCanvas)
  }
}
