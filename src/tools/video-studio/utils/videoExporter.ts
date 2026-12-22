import { PREFERRED_MIME_TYPES } from '../configs/videoPresets'
import type { VideoExportOptions, VideoExportResult, VideoFilterState } from '../types/video'
import { buildCssFilterString, computeCropRect, computeOutputDimensions } from './videoFormat'

export function pickSupportedMimeType(): { mimeType: string; extension: 'webm' | 'mp4' } {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('MediaRecorder is not supported in this browser.')
  }
  for (const mime of PREFERRED_MIME_TYPES) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return { mimeType: mime, extension: mime.includes('mp4') ? 'mp4' : 'webm' }
    }
  }
  return { mimeType: 'video/webm', extension: 'webm' }
}

export function drawTransformedFrame(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  outW: number,
  outH: number,
  filters?: VideoFilterState,
): void {
  const aspect = filters?.aspect ?? 'original'
  const rotate = filters?.rotate ?? 0
  const { sx, sy, sw, sh } = computeCropRect(video.videoWidth, video.videoHeight, aspect)

  ctx.save()
  ctx.filter = buildCssFilterString(filters)
  ctx.clearRect(0, 0, outW, outH)
  ctx.translate(outW / 2, outH / 2)
  ctx.rotate((rotate * Math.PI) / 180)
  ctx.scale(filters?.flipH ? -1 : 1, filters?.flipV ? -1 : 1)

  const swapped = rotate === 90 || rotate === 270
  const drawW = swapped ? outH : outW
  const drawH = swapped ? outW : outH
  ctx.drawImage(video, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH)
  ctx.restore()
}

export async function exportProcessedVideo(
  srcUrl: string,
  options: VideoExportOptions,
): Promise<VideoExportResult> {
  const { mimeType, extension } = pickSupportedMimeType()
  const video = document.createElement('video')
  video.src = srcUrl
  video.playsInline = true
  video.preload = 'auto'
  video.muted = options.mute
  video.playbackRate = options.playbackRate

  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve()
    video.onerror = () => reject(new Error('Could not decode video source.'))
  })

  const crop = computeCropRect(video.videoWidth, video.videoHeight, options.filters?.aspect ?? 'original')
  const { width, height } = computeOutputDimensions(crop.sw, crop.sh, options.maxHeight, options.filters?.rotate ?? 0)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable.')

  const canvasStream = canvas.captureStream(30)
  const captureVideo = video as HTMLVideoElement & { captureStream?: () => MediaStream; mozCaptureStream?: () => MediaStream }
  if (!options.mute) {
    const mediaStream = captureVideo.captureStream?.() ?? captureVideo.mozCaptureStream?.()
    mediaStream?.getAudioTracks().forEach((track) => canvasStream.addTrack(track))
  }

  const recorder = new MediaRecorder(canvasStream, { mimeType, videoBitsPerSecond: options.videoBitsPerSecond })
  const chunks: BlobPart[] = []
  recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data) }

  const start = Math.max(0, options.startTime)
  const end = Math.min(video.duration, Math.max(start + 0.1, options.endTime))
  const span = end - start

  await new Promise<void>((resolve, reject) => {
    video.onseeked = () => resolve()
    video.onerror = () => reject(new Error('Seek to start time failed.'))
    video.currentTime = start
  })

  let rafId = 0
  let canceled = false
  const cleanup = () => {
    cancelAnimationFrame(rafId)
    video.pause()
    video.src = ''
    canvasStream.getTracks().forEach((track) => track.stop())
  }

  const donePromise = new Promise<VideoExportResult>((resolve, reject) => {
    recorder.onerror = () => { cleanup(); reject(new Error('Recording failed.')) }
    recorder.onstop = () => {
      cleanup()
      if (canceled) { reject(new Error('Export canceled.')); return }
      const blob = new Blob(chunks, { type: mimeType })
      resolve({ blob, url: URL.createObjectURL(blob), extension, mimeType, size: blob.size, width, height })
    }
  })

  const drawLoop = () => {
    if (options.signal?.aborted) {
      canceled = true
      if (recorder.state !== 'inactive') recorder.stop()
      return
    }
    drawTransformedFrame(ctx, video, width, height, options.filters)
    const pct = Math.min(100, Math.max(0, Math.round(((video.currentTime - start) / span) * 100)))
    options.onProgress?.(pct)
    if (video.currentTime >= end || video.ended) {
      options.onProgress?.(100)
      if (recorder.state !== 'inactive') recorder.stop()
      return
    }
    rafId = requestAnimationFrame(drawLoop)
  }

  recorder.start(250)
  try {
    await video.play()
  } catch (err) {
    canceled = true
    if (recorder.state !== 'inactive') recorder.stop()
    else cleanup()
    throw err
  }
  rafId = requestAnimationFrame(drawLoop)
  return donePromise
}
