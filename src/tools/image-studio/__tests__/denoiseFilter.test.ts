import { describe, expect, it } from 'vitest'
import { applySurfaceDenoise } from '../utils/denoiseFilter'

describe('applySurfaceDenoise', () => {
  it('returns original buffer when level is off', () => {
    const src = new Uint8ClampedArray(3 * 3 * 4).fill(100)
    expect(applySurfaceDenoise(src, 3, 3, 'off')).toBe(src)
  })

  it('smooths low-contrast noise while preserving sharp high-contrast edges', () => {
    const src = new Uint8ClampedArray(3 * 3 * 4)
    for (let i = 0; i < 9; i++) {
      const idx = i * 4
      const val = i === 4 ? 115 : i < 3 ? 250 : 100
      src[idx] = val
      src[idx + 1] = val
      src[idx + 2] = val
      src[idx + 3] = 255
    }
    const out = applySurfaceDenoise(src, 3, 3, 'light')
    const center = out[4 * 4]
    expect(center).toBeLessThan(115)
    expect(center).toBeGreaterThan(100)
    expect(out[0]).toBeGreaterThan(240)
  })
})
