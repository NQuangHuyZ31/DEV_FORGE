import Pica from 'pica'
import type { SharpenMode } from '../types/imageStudio'
import { assertNotAborted } from './memoryHelpers'

const picaInstance = Pica()

export interface PicaResizeOptions {
  sharpenPct?: number
  sharpenMode?: SharpenMode
  isUpscaling?: boolean
  signal?: AbortSignal
}

export function resolveUnsharpConfig(sharpenPct = 0, isUpscaling = false, mode: SharpenMode = 'photo') {
  const sharpen = Math.min(100, Math.max(0, sharpenPct))
  if (sharpen > 0) {
    return mode === 'text'
      ? { unsharpAmount: Math.round(sharpen * 1.5), unsharpRadius: 0.5, unsharpThreshold: 1 }
      : { unsharpAmount: Math.round(sharpen * 1.1), unsharpRadius: 0.6, unsharpThreshold: 5 }
  }
  if (isUpscaling) {
    return { unsharpAmount: 25, unsharpRadius: 0.6, unsharpThreshold: 5 }
  }
  return { unsharpAmount: 0, unsharpRadius: 0, unsharpThreshold: 0 }
}

export async function resizeCanvasWithPica(
  source: HTMLCanvasElement | HTMLImageElement,
  target: HTMLCanvasElement,
  opts: PicaResizeOptions = {},
): Promise<HTMLCanvasElement> {
  assertNotAborted(opts.signal)
  const { unsharpAmount, unsharpRadius, unsharpThreshold } = resolveUnsharpConfig(
    opts.sharpenPct,
    opts.isUpscaling,
    opts.sharpenMode,
  )
  const cancelToken = opts.signal
    ? new Promise<void>((_, reject) => {
        opts.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true })
      })
    : undefined

  try {
    return await picaInstance.resize(source, target, {
      filter: 'lanczos3',
      unsharpAmount,
      unsharpRadius,
      unsharpThreshold,
      ...(cancelToken ? { cancelToken } : {}),
    })
  } catch (err) {
    assertNotAborted(opts.signal)
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    const ctx = target.getContext('2d')
    if (ctx) {
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(source, 0, 0, target.width, target.height)
    }
    return target
  }
}
