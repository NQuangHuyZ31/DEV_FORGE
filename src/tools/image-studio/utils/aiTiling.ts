export const MAX_AI_INPUT_DIM = 1024
export const AI_TILE_SIZE = 128
export const AI_TILE_PAD = 8

export interface AiTileBox {
  inX: number
  inY: number
  inW: number
  inH: number
  outX: number
  outY: number
  outW: number
  outH: number
  cropLeft: number
  cropTop: number
}

export function computeAiInputDimensions(
  naturalW: number,
  naturalH: number,
  maxDim = MAX_AI_INPUT_DIM,
): { width: number; height: number; wasClamped: boolean } {
  const longest = Math.max(naturalW, naturalH)
  if (longest <= maxDim) return { width: naturalW, height: naturalH, wasClamped: false }
  const ratio = maxDim / longest
  return {
    width: Math.max(1, Math.round(naturalW * ratio)),
    height: Math.max(1, Math.round(naturalH * ratio)),
    wasClamped: true,
  }
}

export function computeTileBoxes(
  width: number,
  height: number,
  tileSize = AI_TILE_SIZE,
  pad = AI_TILE_PAD,
): AiTileBox[] {
  const boxes: AiTileBox[] = []
  for (let y = 0; y < height; y += tileSize) {
    for (let x = 0; x < width; x += tileSize) {
      const inX = Math.max(0, x - pad)
      const inY = Math.max(0, y - pad)
      const inX1 = Math.min(width, x + tileSize + pad)
      const inY1 = Math.min(height, y + tileSize + pad)
      boxes.push({
        inX,
        inY,
        inW: inX1 - inX,
        inH: inY1 - inY,
        outX: x,
        outY: y,
        outW: Math.min(tileSize, width - x),
        outH: Math.min(tileSize, height - y),
        cropLeft: x - inX,
        cropTop: y - inY,
      })
    }
  }
  return boxes
}

export function rgbaToNchwFloat32(rgba: Uint8ClampedArray, width: number, height: number): Float32Array {
  const plane = width * height
  const out = new Float32Array(3 * plane)
  for (let i = 0; i < plane; i++) {
    const p = i * 4
    out[i] = rgba[p] / 255
    out[plane + i] = rgba[p + 1] / 255
    out[2 * plane + i] = rgba[p + 2] / 255
  }
  return out
}

export function cropNchwToRgba(
  nchw: Float32Array,
  fullW: number,
  fullH: number,
  cropX: number,
  cropY: number,
  cropW: number,
  cropH: number,
): Uint8ClampedArray {
  const plane = fullW * fullH
  const rgba = new Uint8ClampedArray(cropW * cropH * 4)
  for (let y = 0; y < cropH; y++) {
    const sy = cropY + y
    for (let x = 0; x < cropW; x++) {
      const srcIdx = sy * fullW + (cropX + x)
      const dstIdx = (y * cropW + x) * 4
      rgba[dstIdx] = Math.min(255, Math.max(0, Math.round(nchw[srcIdx] * 255)))
      rgba[dstIdx + 1] = Math.min(255, Math.max(0, Math.round(nchw[plane + srcIdx] * 255)))
      rgba[dstIdx + 2] = Math.min(255, Math.max(0, Math.round(nchw[2 * plane + srcIdx] * 255)))
      rgba[dstIdx + 3] = 255
    }
  }
  return rgba
}
