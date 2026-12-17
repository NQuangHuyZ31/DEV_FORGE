import type { InferenceSession, Tensor } from 'onnxruntime-web'
import { computeAiInputDimensions, computeTileBoxes, cropNchwToRgba, rgbaToNchwFloat32 } from './aiTiling'
import { canvasToBlobAsync, loadImageElement } from './canvasProcessor'
import { assertNotAborted, releaseCanvas } from './memoryHelpers'
import { resizeCanvasWithPica } from './picaProcessor'

const MODEL_URL = 'https://huggingface.co/Heliosoph/realesrgan-onnx/resolve/main/realesr-general-x4v3.onnx'

export type AiBackend = 'webgpu' | 'wasm'

let cachedSession: { session: InferenceSession; backend: AiBackend } | null = null

async function getOrtSession(onProgress?: (percent: number, stage: string) => void) {
  const ort = await import('onnxruntime-web')
  ort.env.wasm.numThreads = 1
  if (cachedSession) return { ort, ...cachedSession }

  onProgress?.(10, 'Downloading AI model (~5 MB)...')
  const hasWebGpu = typeof navigator !== 'undefined' && 'gpu' in navigator
  if (hasWebGpu) {
    try {
      const session = await ort.InferenceSession.create(MODEL_URL, { executionProviders: ['webgpu'] })
      cachedSession = { session, backend: 'webgpu' }
      return { ort, ...cachedSession }
    } catch {
      // Fallback to WASM when WebGPU adapter is unavailable
    }
  }
  const session = await ort.InferenceSession.create(MODEL_URL, { executionProviders: ['wasm'] })
  cachedSession = { session, backend: 'wasm' }
  return { ort, ...cachedSession }
}

export async function runAiUpscale(
  src: string,
  scale: 2 | 4,
  options?: { signal?: AbortSignal; onProgress?: (percent: number, stage: string) => void },
): Promise<{ blob: Blob; width: number; height: number; backend: AiBackend; wasClamped: boolean }> {
  const report = options?.onProgress
  const img = await loadImageElement(src)
  assertNotAborted(options?.signal)
  const { width: inW, height: inH, wasClamped } = computeAiInputDimensions(img.naturalWidth, img.naturalHeight)
  const { ort, session, backend } = await getOrtSession(report)
  assertNotAborted(options?.signal)

  let inCanvas: HTMLCanvasElement | null = null
  let out4xCanvas: HTMLCanvasElement | null = null
  let out2xCanvas: HTMLCanvasElement | null = null
  try {
    inCanvas = document.createElement('canvas')
    inCanvas.width = inW
    inCanvas.height = inH
    const inCtx = inCanvas.getContext('2d')
    if (!inCtx) throw new Error('Canvas 2D context unavailable')
    inCtx.drawImage(img, 0, 0, inW, inH)

    out4xCanvas = document.createElement('canvas')
    out4xCanvas.width = inW * 4
    out4xCanvas.height = inH * 4
    const outCtx = out4xCanvas.getContext('2d')
    if (!outCtx) throw new Error('Canvas 2D context unavailable')

    const tiles = computeTileBoxes(inW, inH)
    const inputName = session.inputNames[0]
    const outputName = session.outputNames[0]

    for (let i = 0; i < tiles.length; i++) {
      assertNotAborted(options?.signal)
      const tile = tiles[i]
      const tileImg = inCtx.getImageData(tile.inX, tile.inY, tile.inW, tile.inH)
      const nchw = rgbaToNchwFloat32(tileImg.data, tile.inW, tile.inH)
      const tensor = new ort.Tensor('float32', nchw, [1, 3, tile.inH, tile.inW]) as Tensor
      const results = await session.run({ [inputName]: tensor })
      const outTensor = results[outputName]
      const outData = outTensor.data as Float32Array
      const rgba = cropNchwToRgba(outData, tile.inW * 4, tile.inH * 4, tile.cropLeft * 4, tile.cropTop * 4, tile.outW * 4, tile.outH * 4)
      outCtx.putImageData(new ImageData(new Uint8ClampedArray(rgba), tile.outW * 4, tile.outH * 4), tile.outX * 4, tile.outY * 4)
      const pct = 15 + Math.round(((i + 1) / tiles.length) * 75)
      report?.(pct, `AI Upscale (${backend.toUpperCase()}): Tile ${i + 1}/${tiles.length}`)
      await new Promise((r) => setTimeout(r, 0))
    }

    let finalCanvas = out4xCanvas
    if (scale === 2) {
      report?.(93, 'Resampling to 2x...')
      out2xCanvas = document.createElement('canvas')
      out2xCanvas.width = inW * 2
      out2xCanvas.height = inH * 2
      await resizeCanvasWithPica(out4xCanvas, out2xCanvas, { signal: options?.signal })
      finalCanvas = out2xCanvas
    }

    report?.(98, 'Encoding AI result...')
    const blob = await canvasToBlobAsync(finalCanvas, 'image/png', 100)
    return { blob, width: finalCanvas.width, height: finalCanvas.height, backend, wasClamped }
  } finally {
    releaseCanvas(inCanvas, out4xCanvas, out2xCanvas)
  }
}
