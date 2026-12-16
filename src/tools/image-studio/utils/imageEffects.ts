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
