import type { VideoFrameFormat } from '../types/video'

function seekTo(video: HTMLVideoElement, timeSec: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const clamped = Math.max(0, Math.min(video.duration || 0, timeSec))
    const onSeeked = () => { cleanup(); resolve() }
    const onError = () => { cleanup(); reject(new Error('Seek failed')) }
    const cleanup = () => {
      video.removeEventListener('seeked', onSeeked)
      video.removeEventListener('error', onError)
    }
    video.addEventListener('seeked', onSeeked, { once: true })
    video.addEventListener('error', onError, { once: true })
    video.currentTime = clamped
  })
}

export function captureCurrentFrameBlob(
  video: HTMLVideoElement,
  format: VideoFrameFormat,
  quality = 0.92,
): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = video.videoWidth || 640
  canvas.height = video.videoHeight || 360
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.reject(new Error('Canvas context unavailable'))
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Failed to encode frame'))),
      format,
      format === 'image/png' ? undefined : quality,
    )
  })
}

export async function generateContactSheetBlob(
  srcUrl: string,
  cols: number,
  rows: number,
  format: VideoFrameFormat,
  onProgress?: (pct: number) => void,
): Promise<Blob> {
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

    const totalFrames = cols * rows
    const tileW = 480
    const rawRatio = video.videoWidth > 0 ? video.videoHeight / video.videoWidth : 9 / 16
    const ratio = Math.max(0.25, Math.min(2.5, Number.isFinite(rawRatio) ? rawRatio : 9 / 16))
    const tileH = Math.round(tileW * ratio)
    const gap = 8

    const canvas = document.createElement('canvas')
    canvas.width = cols * tileW + (cols + 1) * gap
    canvas.height = rows * tileH + (rows + 1) * gap
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas context unavailable')

    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    const duration = Math.max(0.1, video.duration || 1)
    for (let i = 0; i < totalFrames; i++) {
      const t = ((i + 0.5) / totalFrames) * duration
      await seekTo(video, t)
      const c = i % cols
      const r = Math.floor(i / cols)
      const x = gap + c * (tileW + gap)
      const y = gap + r * (tileH + gap)
      ctx.drawImage(video, x, y, tileW, tileH)

      const label = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
      ctx.fillStyle = 'rgba(0,0,0,0.65)'
      ctx.fillRect(x + 8, y + tileH - 28, 56, 20)
      ctx.fillStyle = '#fff'
      ctx.font = 'bold 12px monospace'
      ctx.fillText(label, x + 16, y + tileH - 14)

      onProgress?.(Math.round(((i + 1) / totalFrames) * 100))
    }

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Failed to encode contact sheet'))),
        format,
        format === 'image/png' ? undefined : 0.9,
      )
    })
  } finally {
    video.pause()
    video.src = ''
  }
}
