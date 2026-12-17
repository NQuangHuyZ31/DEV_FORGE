import type { DenoiseLevel } from '../types/imageStudio'
import { applySurfaceDenoise } from '../utils/denoiseFilter'

interface DenoiseWorkerRequest {
  id: number
  buffer: ArrayBuffer
  width: number
  height: number
  level: DenoiseLevel
}

self.onmessage = (event: MessageEvent<DenoiseWorkerRequest>) => {
  const { id, buffer, width, height, level } = event.data
  const src = new Uint8ClampedArray(buffer)
  const result = applySurfaceDenoise(src, width, height, level)
  const outBuffer = result.buffer as ArrayBuffer
  self.postMessage({ id, buffer: outBuffer }, { transfer: [outBuffer] })
}
