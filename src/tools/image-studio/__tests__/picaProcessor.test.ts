import { describe, expect, it } from 'vitest'
import { resolveUnsharpConfig } from '../utils/picaProcessor'

describe('resolveUnsharpConfig', () => {
  it('uses smooth edge-targeted unsharp settings when sharpen > 0', () => {
    expect(resolveUnsharpConfig(100, true)).toEqual({
      unsharpAmount: 110,
      unsharpRadius: 0.6,
      unsharpThreshold: 5,
    })
    expect(resolveUnsharpConfig(50, false)).toEqual({
      unsharpAmount: 55,
      unsharpRadius: 0.6,
      unsharpThreshold: 5,
    })
    expect(resolveUnsharpConfig(50, false, 'text')).toEqual({
      unsharpAmount: 75,
      unsharpRadius: 0.5,
      unsharpThreshold: 1,
    })
  })

  it('applies subtle edge sharpening when upscaling with sharpen at 0', () => {
    expect(resolveUnsharpConfig(0, true)).toEqual({
      unsharpAmount: 25,
      unsharpRadius: 0.6,
      unsharpThreshold: 5,
    })
  })

  it('disables unsharp when not upscaling and sharpen is 0', () => {
    expect(resolveUnsharpConfig(0, false)).toEqual({
      unsharpAmount: 0,
      unsharpRadius: 0,
      unsharpThreshold: 0,
    })
  })
})
