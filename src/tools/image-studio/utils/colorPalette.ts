import { loadImageElement } from './canvasProcessor'

function toHex(n: number): string {
  return n.toString(16).padStart(2, '0')
}

export function extractPaletteFromData(data: Uint8ClampedArray, maxColors = 6): string[] {
  const counts = new Map<string, number>()
  const step = 4 * 4 // sample every 4th pixel for speed
  for (let i = 0; i < data.length; i += step) {
    if (data[i + 3] < 128) continue
    const r = Math.min(255, Math.round(data[i] / 24) * 24)
    const g = Math.min(255, Math.round(data[i + 1] / 24) * 24)
    const b = Math.min(255, Math.round(data[i + 2] / 24) * 24)
    const hex = `#${toHex(r)}${toHex(g)}${toHex(b)}`
    counts.set(hex, (counts.get(hex) ?? 0) + 1)
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxColors)
    .map(([hex]) => hex)
}

export async function extractImagePalette(src: string, maxColors = 6): Promise<string[]> {
  try {
    const img = await loadImageElement(src)
    const canvas = document.createElement('canvas')
    canvas.width = 48
    canvas.height = 48
    const ctx = canvas.getContext('2d')
    if (!ctx) return []
    ctx.drawImage(img, 0, 0, 48, 48)
    const imgData = ctx.getImageData(0, 0, 48, 48)
    return extractPaletteFromData(imgData.data, maxColors)
  } catch {
    return []
  }
}
