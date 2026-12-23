import type { GifExportConfig, GifPlaybackMode, GifTransition } from '../types/video'
import { convertVideoToGifWithFFmpeg } from './ffmpegConverter'
import { buildFrameSequence, drawCaptionText } from './gifCanvasHelper'
import { drawBitmapFit, renderTransitionFrame } from './gifTransitions'
import { computeCropRect, seekTo } from './videoFormat'

interface WorkerFrame { data: Uint8ClampedArray; delay?: number }

function encodeInWorker(
  frames: WorkerFrame[], width: number, height: number, delayMs: number,
  maxColors: number, loop: boolean, onProgress?: (pct: number) => void, signal?: AbortSignal,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../workers/gifEncoder.worker.ts', import.meta.url), { type: 'module' })
    const cleanup = () => { signal?.removeEventListener('abort', onAbort); worker.terminate() }
    const onAbort = () => { cleanup(); reject(new Error('GIF export canceled.')) }
    if (signal?.aborted) { onAbort(); return }
    signal?.addEventListener('abort', onAbort, { once: true })

    worker.onerror = (err) => { cleanup(); reject(new Error(err.message || 'GIF worker failed.')) }
    worker.onmessage = (e: MessageEvent<{ type: 'ack'; index: number } | { type: 'done'; buffer: ArrayBuffer }>) => {
      if (e.data.type === 'ack') onProgress?.(40 + Math.round(((e.data.index + 1) / frames.length) * 60))
      else if (e.data.type === 'done') { cleanup(); resolve(new Blob([e.data.buffer], { type: 'image/gif' })) }
    }

    worker.postMessage({ type: 'init', width, height, delayMs, maxColors, repeat: loop ? 0 : -1 })
    frames.forEach((f, index) => {
      const buf = f.data.buffer
      worker.postMessage({ type: 'frame', data: buf, index, delay: f.delay }, [buf])
    })
    worker.postMessage({ type: 'finish' })
  })
}

export async function exportVideoToGif(srcUrl: string, cfg: GifExportConfig, sourceFile?: File): Promise<Blob> {
  if (cfg.engine === 'hq' && sourceFile) return convertVideoToGifWithFFmpeg(sourceFile, cfg)

  const video = document.createElement('video')
  video.src = srcUrl; video.muted = true; video.playsInline = true; video.preload = 'auto'
  try {
    await new Promise<void>((res, rej) => { video.onloadedmetadata = () => res(); video.onerror = () => rej(new Error('Failed to load video')) })
    const duration = Math.max(0.2, Math.min(video.duration, cfg.endTime) - Math.max(0, cfg.startTime))
    const safeFps = Math.max(1, Math.min(20, cfg.fps))
    const totalFrames = Math.max(1, Math.min(180, Math.floor(duration * safeFps)))
    const delayMs = Math.max(20, Math.min(2000, Math.round(1000 / (safeFps * cfg.speed))))

    const crop = computeCropRect(video.videoWidth, video.videoHeight, cfg.aspect)
    const outW = Math.max(160, Math.min(960, cfg.width))
    const ratio = crop.sw > 0 ? crop.sh / crop.sw : 9 / 16
    const outH = Math.max(90, Math.min(960, Math.round(outW * Math.max(0.25, Math.min(2.5, ratio)))))

    const canvas = document.createElement('canvas')
    canvas.width = outW; canvas.height = outH
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('Canvas context unavailable')

    const start = Math.max(0, cfg.startTime)
    const rawFrames: Uint8ClampedArray[] = []
    for (let i = 0; i < totalFrames; i++) {
      if (cfg.signal?.aborted) throw new Error('GIF export canceled.')
      await seekTo(video, start + (i / safeFps))
      ctx.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, outW, outH)
      drawCaptionText(ctx, outW, outH, cfg.captionTop, cfg.captionBottom)
      rawFrames.push(ctx.getImageData(0, 0, outW, outH).data)
      cfg.onProgress?.(Math.round(((i + 1) / totalFrames) * 40))
    }

    const ordered = buildFrameSequence(rawFrames, cfg.playbackMode).map((data) => ({ data }))
    return await encodeInWorker(ordered, outW, outH, delayMs, cfg.maxColors, cfg.loop, cfg.onProgress, cfg.signal)
  } finally {
    video.pause(); video.src = ''
  }
}

export async function exportImagesToGif(
  files: File[],
  opts: {
    width: number; delayMs: number; maxColors: 64 | 128 | 256; loop: boolean; playbackMode: GifPlaybackMode
    transition?: GifTransition; captionTop?: string; captionBottom?: string; onProgress?: (pct: number) => void; signal?: AbortSignal
  },
): Promise<Blob> {
  if (files.length === 0) throw new Error('No images selected.')
  const bitmaps = await Promise.all(files.map((f) => createImageBitmap(f)))
  try {
    const outW = Math.max(160, Math.min(960, opts.width))
    const ratio = bitmaps[0].width > 0 ? bitmaps[0].height / bitmaps[0].width : 9 / 16
    const outH = Math.max(90, Math.min(960, Math.round(outW * Math.max(0.25, Math.min(2.5, ratio)))))
    const canvas = document.createElement('canvas')
    canvas.width = outW; canvas.height = outH
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('Canvas context unavailable')

    let seq = [...bitmaps]
    if (opts.playbackMode === 'reverse') seq = seq.reverse()
    else if (opts.playbackMode === 'boomerang' && seq.length > 2) seq = [...seq, ...seq.slice(1, -1).reverse()]

    const transition = opts.transition ?? 'none'
    const steps = transition !== 'none' && seq.length > 1 ? 6 : 0
    const frames: WorkerFrame[] = []

    seq.forEach((bmp, idx) => {
      if (opts.signal?.aborted) throw new Error('GIF export canceled.')
      ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, outW, outH)
      drawBitmapFit(ctx, bmp, outW, outH)
      drawCaptionText(ctx, outW, outH, opts.captionTop, opts.captionBottom)
      frames.push({ data: ctx.getImageData(0, 0, outW, outH).data, delay: opts.delayMs })

      const nextBmp = idx < seq.length - 1 ? seq[idx + 1] : (opts.loop && seq.length > 1 ? seq[0] : null)
      if (steps > 0 && nextBmp) {
        for (let s = 1; s <= steps; s++) {
          renderTransitionFrame(ctx, bmp, nextBmp, s / (steps + 1), transition, outW, outH)
          drawCaptionText(ctx, outW, outH, opts.captionTop, opts.captionBottom)
          frames.push({ data: ctx.getImageData(0, 0, outW, outH).data, delay: 60 })
        }
      }
      opts.onProgress?.(Math.round(((idx + 1) / seq.length) * 40))
    })

    return await encodeInWorker(frames, outW, outH, opts.delayMs, opts.maxColors, opts.loop, opts.onProgress, opts.signal)
  } finally {
    bitmaps.forEach((b) => b.close())
  }
}
