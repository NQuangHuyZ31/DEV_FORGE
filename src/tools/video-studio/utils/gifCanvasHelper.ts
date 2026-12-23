import type { GifPlaybackMode } from '../types/video'

export function drawCaptionText(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  topText?: string,
  bottomText?: string,
): void {
  const top = topText?.trim()
  const bottom = bottomText?.trim()
  if (!top && !bottom) return

  const fontSize = Math.max(14, Math.min(42, Math.round(height * 0.08)))
  ctx.save()
  ctx.font = `800 ${fontSize}px Inter, system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = '#000000'
  ctx.lineWidth = Math.max(3, Math.round(fontSize * 0.16))
  ctx.lineJoin = 'round'

  if (top) {
    ctx.textBaseline = 'top'
    ctx.strokeText(top, width / 2, Math.round(height * 0.04), width - 16)
    ctx.fillText(top, width / 2, Math.round(height * 0.04), width - 16)
  }
  if (bottom) {
    ctx.textBaseline = 'bottom'
    ctx.strokeText(bottom, width / 2, height - Math.round(height * 0.04), width - 16)
    ctx.fillText(bottom, width / 2, height - Math.round(height * 0.04), width - 16)
  }
  ctx.restore()
}

export function buildFrameSequence(frames: Uint8ClampedArray[], mode: GifPlaybackMode): Uint8ClampedArray[] {
  if (mode === 'reverse') return [...frames].reverse()
  if (mode === 'boomerang' && frames.length > 2) {
    const tail = frames.slice(1, -1).reverse().map((f) => new Uint8ClampedArray(f))
    return [...frames, ...tail]
  }
  return frames
}
