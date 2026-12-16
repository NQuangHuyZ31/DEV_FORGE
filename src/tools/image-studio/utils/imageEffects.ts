import type { EditorFilterOptions } from '../types/imageStudio'

export function buildCanvasFilterString(opts: EditorFilterOptions): string {
  return [
    `brightness(${opts.brightness}%)`,
    `contrast(${opts.contrast}%)`,
    `saturate(${opts.saturate}%)`,
    `grayscale(${opts.grayscale}%)`,
    `sepia(${opts.sepia}%)`,
    `hue-rotate(${opts.hueRotate}deg)`,
    `blur(${opts.blur}px)`,
  ].join(' ')
}

export function applyVignette(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  amountPct: number,
): void {
  if (amountPct <= 0) return
  const alpha = Math.min(0.85, (amountPct / 100) * 0.85)
  const cx = width / 2
  const cy = height / 2
  const outer = Math.hypot(cx, cy)
  const grad = ctx.createRadialGradient(cx, cy, outer * 0.35, cx, cy, outer)
  grad.addColorStop(0, 'rgba(0,0,0,0)')
  grad.addColorStop(1, `rgba(0,0,0,${alpha})`)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, width, height)
}

export function drawWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts: Pick<EditorFilterOptions, 'watermarkText' | 'watermarkOpacity' | 'watermarkColor' | 'watermarkPosition'>,
): void {
  if (!opts.watermarkText.trim()) return
  const fontSize = Math.max(16, Math.round(width / 24))
  ctx.font = `600 ${fontSize}px sans-serif`
  ctx.globalAlpha = opts.watermarkOpacity / 100
  ctx.fillStyle = opts.watermarkColor
  const pad = Math.round(fontSize * 0.8)
  const isRight = opts.watermarkPosition.includes('right')
  const isBottom = opts.watermarkPosition.includes('bottom')
  const isCenter = opts.watermarkPosition === 'center'
  ctx.textAlign = isCenter ? 'center' : isRight ? 'right' : 'left'
  ctx.textBaseline = isCenter ? 'middle' : isBottom ? 'bottom' : 'top'
  ctx.fillText(
    opts.watermarkText,
    isCenter ? width / 2 : isRight ? width - pad : pad,
    isCenter ? height / 2 : isBottom ? height - pad : pad,
  )
}
