import type { DenoiseLevel } from '../types/imageStudio'
import { applySurfaceDenoise } from './denoiseFilter'
import { assertNotAborted } from './memoryHelpers'

let workerInstance: Worker | null = null
let requestSeq = 0

function getDenoiseWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null
  if (!workerInstance) {
    workerInstance = new Worker(new URL('../workers/denoise.worker.ts', import.meta.url), { type: 'module' })
  }
  return workerInstance
}

export async function runCanvasDenoise(
  canvas: HTMLCanvasElement,
  level: DenoiseLevel,
  signal?: AbortSignal,
): Promise<void> {
  if (level === 'off') return
  assertNotAborted(signal)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const worker = getDenoiseWorker()

  if (!worker) {
    const out = applySurfaceDenoise(imgData.data, canvas.width, canvas.height, level)
    ctx.putImageData(new ImageData(new Uint8ClampedArray(out), canvas.width, canvas.height), 0, 0)
    return
  }

  const id = ++requestSeq
  const copy = new Uint8ClampedArray(imgData.data)
  const resultBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    const onAbort = () => {
      cleanup()
      reject(new DOMException('Aborted', 'AbortError'))
    }
    const onMessage = (e: MessageEvent<{ id: number; buffer: ArrayBuffer }>) => {
      if (e.data.id !== id) return
      cleanup()
      resolve(e.data.buffer)
    }
    const onError = () => {
      cleanup()
      resolve(applySurfaceDenoise(imgData.data, canvas.width, canvas.height, level).buffer as ArrayBuffer)
    }
    const cleanup = () => {
      worker.removeEventListener('message', onMessage)
      worker.removeEventListener('error', onError)
      signal?.removeEventListener('abort', onAbort)
    }
    signal?.addEventListener('abort', onAbort, { once: true })
    worker.addEventListener('message', onMessage)
    worker.addEventListener('error', onError)
    worker.postMessage({ id, buffer: copy.buffer, width: canvas.width, height: canvas.height, level }, [copy.buffer])
  })

  assertNotAborted(signal)
  ctx.putImageData(new ImageData(new Uint8ClampedArray(resultBuffer), canvas.width, canvas.height), 0, 0)
}
