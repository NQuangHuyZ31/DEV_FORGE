export interface GifExportOptions {
  startTime: number
  endTime: number
  fps: number
  width: number
  onProgress?: (pct: number) => void
  signal?: AbortSignal
}

function seekTo(video: HTMLVideoElement, timeSec: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const clamped = Math.max(0, Math.min(video.duration || 0, timeSec))
    const cleanup = () => {
      video.removeEventListener('seeked', onSeeked)
      video.removeEventListener('error', onError)
    }
    const onSeeked = () => { cleanup(); resolve() }
    const onError = () => { cleanup(); reject(new Error('Seek failed')) }
    video.addEventListener('seeked', onSeeked, { once: true })
    video.addEventListener('error', onError, { once: true })
    video.currentTime = clamped
  })
}

export async function exportVideoToGif(srcUrl: string, options: GifExportOptions): Promise<Blob> {
  const { GIFEncoder, quantize, applyPalette } = await import('gifenc')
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

    const gif = GIFEncoder()
    const start = Math.max(0, options.startTime)

    for (let i = 0; i < totalFrames; i++) {
      if (options.signal?.aborted) throw new Error('GIF export canceled.')
      const t = start + (i / safeFps)
      await seekTo(video, t)
      ctx.drawImage(video, 0, 0, outW, outH)
      const { data } = ctx.getImageData(0, 0, outW, outH)
      const palette = quantize(data, 256)
      const index = applyPalette(data, palette)
      gif.writeFrame(index, outW, outH, { palette, delay: delayMs, repeat: i === 0 ? 0 : undefined })
      options.onProgress?.(Math.round(((i + 1) / totalFrames) * 100))
    }

    gif.finish()
    const bytes = gif.bytes()
    return new Blob([new Uint8Array(bytes)], { type: 'image/gif' })
  } finally {
    video.pause()
    video.src = ''
  }
}
