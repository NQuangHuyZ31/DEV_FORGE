import type { BannerCreateOptions, FrameRenderOptions, ImageOutputFormat } from '../types/imageStudio'
import { canvasToBlobAsync, loadImageElement } from './canvasProcessor'
import { knockoutCenterWhite } from './frameKnockout'
import { drawAlignedImage } from './imageShapeMask'

function fillBackground(ctx: CanvasRenderingContext2D, w: number, h: number, bg: string): void {
  const matches = bg.match(/#[0-9a-fA-F]{3,8}/g)
  if (bg.startsWith('linear-gradient') && matches && matches.length >= 2) {
    const grad = ctx.createLinearGradient(0, 0, w, h)
    grad.addColorStop(0, matches[0])
    grad.addColorStop(1, matches[1])
    ctx.fillStyle = grad
  } else {
    ctx.fillStyle = bg || '#0f172a'
  }
  ctx.fillRect(0, 0, w, h)
}

export async function renderFramedImage(
  src: string,
  opts: FrameRenderOptions,
  format: ImageOutputFormat = 'image/png',
): Promise<{ blob: Blob; dataUrl: string }> {
  const img = await loadImageElement(src)
  const frameImg = opts.style === 'custom' && opts.customFrameUrl ? await loadImageElement(opts.customFrameUrl) : null
  const w = frameImg ? frameImg.naturalWidth : img.naturalWidth
  const h = frameImg ? frameImg.naturalHeight : img.naturalHeight
  const topBar = opts.style === 'macos' || opts.style === 'browser' ? 40 : opts.style === 'phone' ? 28 : 0
  const bottomBar = opts.style === 'polaroid' ? 56 : opts.style === 'phone' ? 28 : 0
  const sideBezel = opts.style === 'polaroid' ? 18 : opts.style === 'phone' ? 14 : 0
  const totalW = w + opts.padding * 2 + sideBezel * 2
  const totalH = h + opts.padding * 2 + topBar + bottomBar

  const canvas = document.createElement('canvas')
  canvas.width = totalW
  canvas.height = totalH
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')

  fillBackground(ctx, totalW, totalH, opts.background)
  const fx = opts.padding
  const fy = opts.padding
  const fw = w + sideBezel * 2
  const fh = h + topBar + bottomBar

  ctx.save()
  if (opts.shadow) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)'
    ctx.shadowBlur = 32
    ctx.shadowOffsetY = 14
  }
  ctx.fillStyle = opts.style === 'polaroid' ? '#ffffff' : opts.style === 'phone' ? '#111827' : '#1e293b'
  ctx.beginPath()
  ctx.roundRect(fx, fy, fw, fh, opts.radius)
  ctx.fill()
  ctx.restore()

  if (opts.style === 'macos' || opts.style === 'browser') {
    ['#ff5f56', '#ffbd2e', '#27c93f'].forEach((c, idx) => {
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.arc(fx + 18 + idx * 18, fy + 20, 6, 0, Math.PI * 2)
      ctx.fill()
    })
    if (opts.title.trim()) {
      ctx.fillStyle = '#cbd5e1'
      ctx.font = '500 13px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(opts.title, fx + fw / 2, fy + 25)
    }
  } else if (opts.style === 'phone') {
    ctx.fillStyle = '#334155'
    ctx.beginPath()
    ctx.roundRect(fx + fw / 2 - 32, fy + 10, 64, 6, 3)
    ctx.fill()
  }

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(fx + sideBezel, fy + topBar, w, h, opts.style === 'none' ? opts.radius : 4)
  ctx.clip()
  ctx.translate(fx + sideBezel + w / 2, fy + topBar + h / 2)
  const coverScale = frameImg ? Math.max(w / img.naturalWidth, h / img.naturalHeight) : 1
  const drawW = img.naturalWidth * coverScale
  const drawH = img.naturalHeight * coverScale
  drawAlignedImage(ctx, img, 0, 0, img.naturalWidth, img.naturalHeight, drawW, drawH, opts.zoom ?? 100, opts.offsetX ?? 0, opts.offsetY ?? 0)
  ctx.restore()

  if (frameImg) {
    const overlay = opts.removeCenterWhite !== false
      ? knockoutCenterWhite(frameImg, opts.whiteTolerance ?? 35)
      : frameImg
    ctx.drawImage(overlay, fx, fy, fw, fh)
  }

  if (opts.style === 'polaroid' && opts.caption.trim()) {
    ctx.fillStyle = '#1e293b'
    ctx.font = '600 18px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(opts.caption, fx + fw / 2, fy + topBar + h + 36)
  }

  const blob = await canvasToBlobAsync(canvas, format, 94)
  return { blob, dataUrl: canvas.toDataURL(format) }
}

export async function renderGeneratedBanner(
  opts: BannerCreateOptions,
  format: ImageOutputFormat = 'image/png',
): Promise<{ blob: Blob; dataUrl: string }> {
  const canvas = document.createElement('canvas')
  canvas.width = opts.width
  canvas.height = opts.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')

  fillBackground(ctx, opts.width, opts.height, opts.background)
  ctx.textAlign = 'center'
  ctx.fillStyle = opts.textColor

  if (opts.badge.trim()) {
    ctx.font = `600 ${Math.max(14, Math.round(opts.width / 48))}px sans-serif`
    ctx.globalAlpha = 0.85
    ctx.fillText(opts.badge.toUpperCase(), opts.width / 2, opts.height * 0.34)
    ctx.globalAlpha = 1
  }

  const titleSize = Math.max(24, Math.round(opts.width / 18))
  ctx.font = `700 ${titleSize}px sans-serif`
  ctx.fillText(opts.title || `${opts.width} × ${opts.height}`, opts.width / 2, opts.height * 0.5)

  if (opts.subtitle.trim()) {
    ctx.font = `400 ${Math.max(16, Math.round(opts.width / 38))}px sans-serif`
    ctx.globalAlpha = 0.85
    ctx.fillText(opts.subtitle, opts.width / 2, opts.height * 0.62)
  }

  const blob = await canvasToBlobAsync(canvas, format, 94)
  return { blob, dataUrl: canvas.toDataURL(format) }
}
