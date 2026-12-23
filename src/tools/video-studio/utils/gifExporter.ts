import { seekTo } from './videoFormat'

export interface GifExportOptions {
  startTime: number
  endTime: number
  fps: number
  width: number
  onProgress?: (pct: number) => void
  signal?: AbortSignal
}

function encodeInWorker(
  frames: Array<{ data: Uint8ClampedArray; index: number }>,
  width: number,
  height: number,
  delayMs: number,
  onProgress?: (pct: number) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../workers/gifEncoder.worker.ts', import.meta.url), { type: 'module' })
    const cleanup = () => { signal?.removeEventListener('abort', onAbort); worker.terminate() }
    const onAbort = () => { cleanup(); reject(new Error('GIF export canceled.')) }
    if (signal?.aborted) { onAbort(); return }
    signal?.addEventListener('abort', onAbort, { once: true })

    worker.onerror = (err) => { cleanup(); reject(new Error(err.message || 'GIF worker failed.')) }
    worker.onmessage = (e: MessageEvent<{ type: 'ack'; index: number } | { type: 'done'; buffer: ArrayBuffer }>) => {
      if (e.data.type === 'ack') {
        const pct = 40 + Math.round(((e.data.index + 1) / frames.length) * 60)
        onProgress?.(pct)
      } else if (e.data.type === 'done') {
        const blob = new Blob([e.data.buffer], { type: 'image/gif' })
        cleanup()
        resolve(blob)
      }
    }

    worker.postMessage({ type: 'init', width, height, delayMs })
    for (const f of frames) {
      const buf = f.data.buffer
      worker.postMessage({ type: 'frame', data: buf, index: f.index }, [buf])
    }
    worker.postMessage({ type: 'finish' })
  })
}

export async function exportVideoToGif(srcUrl: string, options: GifExportOptions): Promise<Blob> {
  const video = document.createElement('video')
  video.src = srcUrl
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve()
      video.onerror = () => reject(new Error('Failed to load video'))
    })

    const duration = Math.max(0.2, Math.min(video.duration, options.endTime) - Math.max(0, options.startTime))
    const safeFps = Math.max(1, Math.min(20, options.fps))
    const totalFrames = Math.max(1, Math.min(180, Math.floor(duration * safeFps)))
    const delayMs = Math.round(1000 / safeFps)

    const outW = Math.max(160, Math.min(960, options.width))
    const ratio = video.videoWidth > 0 ? video.videoHeight / video.videoWidth : 9 / 16
    const outH = Math.max(90, Math.min(960, Math.round(outW * Math.max(0.25, Math.min(2.5, ratio)))))

    const canvas = document.createElement('canvas')
    canvas.width = outW
    canvas.height = outH
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('Canvas context unavailable')

    const start = Math.max(0, options.startTime)
    const frames: Array<{ data: Uint8ClampedArray; index: number }> = []
    for (let i = 0; i < totalFrames; i++) {
      if (options.signal?.aborted) throw new Error('GIF export canceled.')
      await seekTo(video, start + (i / safeFps))
      ctx.drawImage(video, 0, 0, outW, outH)
      frames.push({ data: ctx.getImageData(0, 0, outW, outH).data, index: i })
      options.onProgress?.(Math.round(((i + 1) / totalFrames) * 40))
    }

    return await encodeInWorker(frames, outW, outH, delayMs, options.onProgress, options.signal)
  } finally {
    video.pause()
    video.src = ''
  }
}
