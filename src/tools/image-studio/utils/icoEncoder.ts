import JSZip from 'jszip'
import { canvasToBlobAsync, loadImageElement } from './canvasProcessor'
import { releaseCanvas } from './memoryHelpers'

export interface FaviconVariant {
  size: number
  filename: string
  blob: Blob
  previewUrl: string
}

export function buildIcoFromPngs(entries: Array<{ size: number; bytes: Uint8Array }>): Uint8Array {
  const count = entries.length
  const headerSize = 6 + count * 16
  const totalPayload = entries.reduce((sum, e) => sum + e.bytes.byteLength, 0)
  const out = new Uint8Array(headerSize + totalPayload)
  const view = new DataView(out.buffer)

  view.setUint16(0, 0, true) // Reserved
  view.setUint16(2, 1, true) // Type 1 = ICO
  view.setUint16(4, count, true)

  let offset = headerSize
  entries.forEach((entry, i) => {
    const dir = 6 + i * 16
    const dim = entry.size >= 256 ? 0 : entry.size
    out[dir] = dim
    out[dir + 1] = dim
    out[dir + 2] = 0
    out[dir + 3] = 0
    view.setUint16(dir + 4, 1, true) // Color planes
    view.setUint16(dir + 6, 32, true) // Bits per pixel
    view.setUint32(dir + 8, entry.bytes.byteLength, true)
    view.setUint32(dir + 12, offset, true)
    out.set(entry.bytes, offset)
    offset += entry.bytes.byteLength
  })
  return out
}

export async function generateFaviconSuite(
  src: string,
  sizes: number[],
  bgColor: string,
  paddingPct: number,
  radiusPct: number,
): Promise<{ variants: FaviconVariant[]; icoBlob: Blob; zipBlob: Blob }> {
  const img = await loadImageElement(src)
  const variants: FaviconVariant[] = []
  const icoEntries: Array<{ size: number; bytes: Uint8Array }> = []
  const zip = new JSZip()

  for (const size of sizes) {
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    try {
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas 2D context unavailable')
      const r = Math.round((size * radiusPct) / 200)
      ctx.beginPath()
      ctx.roundRect(0, 0, size, size, r)
      ctx.clip()
      if (bgColor && bgColor !== 'transparent') {
        ctx.fillStyle = bgColor
        ctx.fillRect(0, 0, size, size)
      }
      const pad = Math.round((size * paddingPct) / 100)
      ctx.drawImage(img, pad, pad, size - pad * 2, size - pad * 2)
      const blob = await canvasToBlobAsync(canvas, 'image/png', 100)
      const filename =
        size === 180 ? 'apple-touch-icon.png' : size >= 192 ? `android-chrome-${size}x${size}.png` : `favicon-${size}x${size}.png`
      variants.push({ size, filename, blob, previewUrl: URL.createObjectURL(blob) })
      zip.file(filename, blob)
      if (size <= 48) {
        icoEntries.push({ size, bytes: new Uint8Array(await blob.arrayBuffer()) })
      }
    } finally {
      releaseCanvas(canvas)
    }
  }

  const icoBytes = buildIcoFromPngs(icoEntries)
  const icoBlob = new Blob([new Uint8Array(icoBytes)], { type: 'image/x-icon' })
  zip.file('favicon.ico', icoBlob)
  zip.file('site.webmanifest', JSON.stringify({
    name: 'DevForge App',
    short_name: 'DevForge',
    icons: [
      { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    theme_color: bgColor === 'transparent' ? '#ffffff' : bgColor,
    display: 'standalone',
  }, null, 2))
  const zipBlob = await zip.generateAsync({ type: 'blob' })
  return { variants, icoBlob, zipBlob }
}

export async function buildZipFromFiles(files: Array<{ name: string; blob: Blob }>): Promise<Blob> {
  const zip = new JSZip()
  files.forEach((f) => zip.file(f.name, f.blob))
  return zip.generateAsync({ type: 'blob' })
}

export const FAVICON_HTML_SNIPPET = `<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/site.webmanifest" />`
