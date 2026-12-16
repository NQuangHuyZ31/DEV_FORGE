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

export function applySharpenData(
  src: Uint8ClampedArray,
  dst: Uint8ClampedArray,
  width: number,
  height: number,
  amountPct: number,
): void {
  const k = Math.min(1, Math.max(0, amountPct / 100)) * 1.4
  if (k <= 0 || width < 3 || height < 3) {
    dst.set(src)
    return
  }
  const center = 1 + 4 * k
  const side = -k
  dst.set(src)
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4
      const up = idx - width * 4
      const down = idx + width * 4
      const left = idx - 4
      const right = idx + 4
      for (let c = 0; c < 3; c++) {
        const val =
          src[idx + c] * center +
          (src[up + c] + src[down + c] + src[left + c] + src[right + c]) * side
        dst[idx + c] = val < 0 ? 0 : val > 255 ? 255 : Math.round(val)
      }
    }
  }
}

export function applySharpenConvolution(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  amountPct: number,
): void {
  if (amountPct <= 0 || width < 3 || height < 3) return
  const imgData = ctx.getImageData(0, 0, width, height)
  const out = new Uint8ClampedArray(imgData.data.length)
  applySharpenData(imgData.data, out, width, height, amountPct)
  imgData.data.set(out)
  ctx.putImageData(imgData, 0, 0)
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
