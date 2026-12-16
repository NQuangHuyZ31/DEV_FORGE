import { describe, expect, it } from 'vitest'
import type { EditorFilterOptions } from '../types/imageStudio'
import { applySharpenData, buildCanvasFilterString } from '../utils/imageEffects'

const baseOpts: EditorFilterOptions = {
  rotate: 0, flipH: false, flipV: false, cropRatio: 'original', shape: 'none', targetWidth: 0,
  zoom: 100, offsetX: 0, offsetY: 0, effectPreset: 'none',
  brightness: 105, contrast: 120, saturate: 130, grayscale: 0, sepia: 15, hueRotate: 180, blur: 1,
  sharpen: 50, vignette: 25,
  watermarkText: '', watermarkPosition: 'bottom-right', watermarkOpacity: 70, watermarkColor: '#ffffff',
}

describe('imageEffects', () => {
  it('builds CSS Canvas filter string including sepia and hue-rotate', () => {
    expect(buildCanvasFilterString(baseOpts)).toBe(
      'brightness(105%) contrast(120%) saturate(130%) grayscale(0%) sepia(15%) hue-rotate(180deg) blur(1px)',
    )
  })

  it('increases edge contrast on center pixel via 3x3 sharpen kernel', () => {
    const src = new Uint8ClampedArray([
      100, 100, 100, 255, 100, 100, 100, 255, 100, 100, 100, 255,
      100, 100, 100, 255, 150, 150, 150, 255, 100, 100, 100, 255,
      100, 100, 100, 255, 100, 100, 100, 255, 100, 100, 100, 255,
    ])
    const dst = new Uint8ClampedArray(src.length)
    applySharpenData(src, dst, 3, 3, 50)
    expect(dst[4 * 4]).toBeGreaterThan(150)
    expect(dst[4 * 4 + 3]).toBe(255)
  })
})
