import type { DenoiseLevel } from '../types/imageStudio'

/**
 * Fast edge-preserving surface blur over RGBA pixels.
 * Smooths low-contrast JPEG/sensor noise while keeping sharp edges intact.
 */
export function applySurfaceDenoise(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  level: DenoiseLevel,
): Uint8ClampedArray {
  if (level === 'off' || width < 3 || height < 3) return src
  const maxDiff = level === 'medium' ? 96 : 54
  const out = new Uint8ClampedArray(src.length)

  for (let y = 0; y < height; y++) {
    const y0 = y > 0 ? y - 1 : 0
    const y1 = y < height - 1 ? y + 1 : height - 1
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4
      const cr = src[idx]
      const cg = src[idx + 1]
      const cb = src[idx + 2]
      let sr = cr * 2
      let sg = cg * 2
      let sb = cb * 2
      let weight = 2

      const x0 = x > 0 ? x - 1 : 0
      const x1 = x < width - 1 ? x + 1 : width - 1
      for (let ny = y0; ny <= y1; ny++) {
        for (let nx = x0; nx <= x1; nx++) {
          if (nx === x && ny === y) continue
          const nIdx = (ny * width + nx) * 4
          const nr = src[nIdx]
          const ng = src[nIdx + 1]
          const nb = src[nIdx + 2]
          if (Math.abs(nr - cr) + Math.abs(ng - cg) + Math.abs(nb - cb) <= maxDiff) {
            sr += nr
            sg += ng
            sb += nb
            weight += 1
          }
        }
      }

      out[idx] = Math.round(sr / weight)
      out[idx + 1] = Math.round(sg / weight)
      out[idx + 2] = Math.round(sb / weight)
      out[idx + 3] = src[idx + 3]
    }
  }
  return out
}
