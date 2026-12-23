import { ALLOWED_VIDEO_EXTENSIONS, ASPECT_OPTIONS, MAX_CANVAS_SIDE } from '../configs/videoPresets'
import type { VideoAspectPreset, VideoFilterState } from '../types/video'

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00'
  const total = Math.floor(seconds)
  const hrs = Math.floor(total / 3600)
  const mins = Math.floor((total % 3600) / 60)
  const secs = total % 60
  const mm = String(mins).padStart(2, '0')
  const ss = String(secs).padStart(2, '0')
  return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`
}

export function formatVideoSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function buildCssFilterString(f?: VideoFilterState): string {
  if (!f) return 'none'
  const parts: string[] = []
  if (f.brightness !== 100) parts.push(`brightness(${f.brightness}%)`)
  if (f.contrast !== 100) parts.push(`contrast(${f.contrast}%)`)
  if (f.saturation !== 100) parts.push(`saturate(${f.saturation}%)`)
  if (f.grayscale > 0) parts.push(`grayscale(${f.grayscale}%)`)
  if (f.blur > 0) parts.push(`blur(${f.blur}px)`)
  return parts.length > 0 ? parts.join(' ') : 'none'
}

export function computeCropRect(
  srcW: number,
  srcH: number,
  aspect: VideoAspectPreset,
): { sx: number; sy: number; sw: number; sh: number } {
  const targetRatio = ASPECT_OPTIONS.find((a) => a.value === aspect)?.ratio ?? null
  if (!targetRatio || srcW <= 0 || srcH <= 0) {
    return { sx: 0, sy: 0, sw: srcW, sh: srcH }
  }
  const srcRatio = srcW / srcH
  if (Math.abs(srcRatio - targetRatio) < 0.01) {
    return { sx: 0, sy: 0, sw: srcW, sh: srcH }
  }
  if (srcRatio > targetRatio) {
    const sw = Math.round(srcH * targetRatio)
    return { sx: Math.round((srcW - sw) / 2), sy: 0, sw, sh: srcH }
  }
  const sh = Math.round(srcW / targetRatio)
  return { sx: 0, sy: Math.round((srcH - sh) / 2), sw: srcW, sh }
}

export function computeOutputDimensions(
  cropW: number,
  cropH: number,
  maxHeight: number | null,
  rotate: 0 | 90 | 180 | 270 = 0,
): { width: number; height: number } {
  const swapped = rotate === 90 || rotate === 270
  let w = swapped ? cropH : cropW
  let h = swapped ? cropW : cropH
  if (maxHeight && h > maxHeight) {
    const scale = maxHeight / h
    w = Math.round(w * scale)
    h = maxHeight
  }
  const longest = Math.max(w, h)
  if (longest > MAX_CANVAS_SIDE) {
    const scale = MAX_CANVAS_SIDE / longest
    w = Math.round(w * scale)
    h = Math.round(h * scale)
  }
  // Ensure even dimensions for video encoders
  return {
    width: Math.max(2, w % 2 === 0 ? w : w - 1),
    height: Math.max(2, h % 2 === 0 ? h : h - 1),
  }
}

export function isValidVideoFile(file: { name: string; type: string }): boolean {
  if (file.type && file.type.startsWith('video/')) return true
  return ALLOWED_VIDEO_EXTENSIONS.test(file.name)
}

export function stripExtension(name: string): string {
  const withoutExt = name.replace(/\.[^.]+$/, '')
  const cleaned = Array.from(withoutExt, (ch) => {
    const code = ch.charCodeAt(0)
    if (code < 32 || '<>:"/\\|?*'.includes(ch)) return '_'
    return ch
  }).join('').trim().slice(0, 120)
  return cleaned || 'video'
}

export function seekTo(video: HTMLVideoElement, timeSec: number): Promise<void> {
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
