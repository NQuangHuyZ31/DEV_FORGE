import { describe, expect, it } from 'vitest'
import { formatBytes, replaceFileExt } from '../utils/canvasProcessor'
import { buildIcoFromPngs, buildZipFromFiles, FAVICON_HTML_SNIPPET } from '../utils/icoEncoder'
import { knockoutCenterWhiteData } from '../utils/frameKnockout'

describe('imageStudio utils', () => {
  it('formats byte sizes and replaces file extensions cleanly', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(2048)).toBe('2.0 KB')
    expect(replaceFileExt('photo.png', 'image/webp')).toBe('photo.webp')
    expect(replaceFileExt('avatar', 'image/jpeg')).toBe('avatar.jpg')
  })

  it('builds a valid multi-size ICO binary header and payload', () => {
    const png16 = new Uint8Array([137, 80, 78, 71, 1, 2])
    const png32 = new Uint8Array([137, 80, 78, 71, 3, 4, 5])
    const ico = buildIcoFromPngs([
      { size: 16, bytes: png16 },
      { size: 32, bytes: png32 },
    ])
    const view = new DataView(ico.buffer)
    expect(view.getUint16(0, true)).toBe(0) // reserved
    expect(view.getUint16(2, true)).toBe(1) // ICO type
    expect(view.getUint16(4, true)).toBe(2) // 2 images
    expect(ico[6]).toBe(16)
    expect(ico[22]).toBe(32)
    expect(ico.byteLength).toBe(6 + 32 + png16.byteLength + png32.byteLength)
  })

  it('bundles files into a valid ZIP archive blob and exposes HTML snippet', async () => {
    const zip = await buildZipFromFiles([{ name: 'hello.txt', blob: new Blob(['devforge'], { type: 'text/plain' }) }])
    expect(zip.size).toBeGreaterThan(20)
    expect(FAVICON_HTML_SNIPPET).toContain('favicon.ico')
  })

  it('knocks out connected center white pixels while preserving outer frame border', () => {
    // 3x3 image: outer ring red (200,0,0,255), center white (255,255,255,255)
    const data = new Uint8ClampedArray(3 * 3 * 4)
    for (let i = 0; i < 9; i++) {
      const idx = i * 4
      const isCenter = i === 4
      data[idx] = isCenter ? 255 : 200
      data[idx + 1] = isCenter ? 255 : 0
      data[idx + 2] = isCenter ? 255 : 0
      data[idx + 3] = 255
    }
    knockoutCenterWhiteData(data, 3, 3, 35)
    expect(data[4 * 4 + 3]).toBe(0)
    expect(data[3]).toBe(255)
  })
})
