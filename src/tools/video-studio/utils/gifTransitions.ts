import type { GifTransition } from '../types/video'

const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

export function drawBitmapFit(ctx: CanvasRenderingContext2D, bmp: ImageBitmap, w: number, h: number): void {
  const scale = Math.min(w / bmp.width, h / bmp.height)
  const dw = bmp.width * scale
  const dh = bmp.height * scale
  ctx.drawImage(bmp, (w - dw) / 2, (h - dh) / 2, dw, dh)
}

function drawTransformed(
  ctx: CanvasRenderingContext2D,
  bmp: ImageBitmap,
  w: number,
  h: number,
  opts: { alpha?: number; tx?: number; scale?: number; rot?: number; blur?: number },
): void {
  ctx.save()
  ctx.globalAlpha = opts.alpha ?? 1
  if (opts.blur && opts.blur > 0.2) ctx.filter = `blur(${opts.blur.toFixed(1)}px)`
  ctx.translate(w / 2 + (opts.tx ?? 0), h / 2)
  if (opts.rot) ctx.rotate(opts.rot)
  if (opts.scale && opts.scale !== 1) ctx.scale(opts.scale, opts.scale)
  ctx.translate(-w / 2, -h / 2)
  drawBitmapFit(ctx, bmp, w, h)
  ctx.restore()
}

export function renderTransitionFrame(
  ctx: CanvasRenderingContext2D,
  fromBmp: ImageBitmap,
  toBmp: ImageBitmap,
  progress: number,
  transition: GifTransition,
  w: number,
  h: number,
): void {
  const p = easeInOut(Math.max(0, Math.min(1, progress)))
  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, w, h)

  if (transition === 'fade') {
    drawTransformed(ctx, fromBmp, w, h, { alpha: 1 - p })
    drawTransformed(ctx, toBmp, w, h, { alpha: p })
    return
  }
  if (transition === 'whip') {
    const blur = Math.sin(progress * Math.PI) * 5
    drawTransformed(ctx, fromBmp, w, h, { tx: -p * w, blur })
    drawTransformed(ctx, toBmp, w, h, { tx: (1 - p) * w, blur })
    return
  }
  if (transition === 'pull') {
    drawTransformed(ctx, fromBmp, w, h, { scale: 1 + p * 0.35, alpha: 1 - p })
    drawTransformed(ctx, toBmp, w, h, { scale: 1.25 - p * 0.25, alpha: p })
    return
  }
  if (transition === 'spin') {
    drawTransformed(ctx, fromBmp, w, h, { scale: 1 - p * 0.3, rot: p * 0.65, alpha: 1 - p })
    drawTransformed(ctx, toBmp, w, h, { scale: 0.7 + p * 0.3, rot: (p - 1) * 0.65, alpha: p })
    return
  }
  if (transition === 'flash') {
    const base = p < 0.5 ? fromBmp : toBmp
    drawBitmapFit(ctx, base, w, h)
    const flashAlpha = Math.sin(progress * Math.PI)
    ctx.fillStyle = `rgba(255, 255, 255, ${(flashAlpha * 0.92).toFixed(2)})`
    ctx.fillRect(0, 0, w, h)
    return
  }
  if (transition === 'glitch') {
    const base = p < 0.5 ? fromBmp : toBmp
    const slices = 6
    const sliceH = Math.ceil(h / slices)
    const jitter = Math.sin(progress * Math.PI) * 24
    for (let i = 0; i < slices; i++) {
      const dx = ((i % 2 === 0 ? 1 : -1) * jitter * Math.sin((i + 1) * progress * 9))
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, i * sliceH, w, sliceH)
      ctx.clip()
      ctx.translate(dx, 0)
      drawBitmapFit(ctx, base, w, h)
      ctx.restore()
    }
    ctx.fillStyle = p < 0.5 ? 'rgba(0, 240, 255, 0.16)' : 'rgba(255, 0, 128, 0.16)'
    ctx.fillRect(0, 0, w, h)
    return
  }
  drawBitmapFit(ctx, toBmp, w, h)
}
