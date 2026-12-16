import Pica from 'pica'
import { assertNotAborted } from './memoryHelpers'

const picaInstance = Pica()

export interface PicaResizeOptions {
  sharpenPct?: number
  signal?: AbortSignal
}

export async function resizeCanvasWithPica(
  source: HTMLCanvasElement | HTMLImageElement,
  target: HTMLCanvasElement,
  opts: PicaResizeOptions = {},
): Promise<HTMLCanvasElement> {
  assertNotAborted(opts.signal)
  const sharpen = Math.min(100, Math.max(0, opts.sharpenPct ?? 0))
  const unsharpAmount = sharpen > 0 ? Math.round(sharpen * 2) : 0
  const cancelToken = opts.signal
    ? new Promise<void>((_, reject) => {
        opts.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true })
      })
    : undefined

  try {
    return await picaInstance.resize(source, target, {
      filter: 'lanczos3',
      unsharpAmount,
      unsharpRadius: unsharpAmount > 0 ? 0.8 : 0,
      unsharpThreshold: unsharpAmount > 0 ? 2 : 0,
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
