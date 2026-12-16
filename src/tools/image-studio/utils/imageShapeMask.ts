import type { ImageShapeMask } from '../types/imageStudio'

export function clipCanvasByShape(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  shape: ImageShapeMask,
): void {
  if (shape === 'none' || shape === 'square') return
  ctx.beginPath()
  if (shape === 'rounded') {
    ctx.roundRect(0, 0, w, h, Math.round(Math.min(w, h) * 0.16))
  } else if (shape === 'circle') {
    const r = Math.min(w, h) / 2
    ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2)
  } else if (shape === 'ellipse') {
    ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2)
  } else if (shape === 'diamond') {
    ctx.moveTo(w / 2, 0)
    ctx.lineTo(w, h / 2)
    ctx.lineTo(w / 2, h)
    ctx.lineTo(0, h / 2)
    ctx.closePath()
  }
  ctx.clip()
}

export function drawAlignedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  dw: number,
  dh: number,
  zoom = 100,
  offsetX = 0,
  offsetY = 0,
): void {
  const scale = Math.max(0.25, zoom / 100)
  const drawW = dw * scale
  const drawH = dh * scale
  const shiftX = (offsetX / 100) * dw
  const shiftY = (offsetY / 100) * dh
  ctx.drawImage(img, sx, sy, sw, sh, -drawW / 2 + shiftX, -drawH / 2 + shiftY, drawW, drawH)
}
