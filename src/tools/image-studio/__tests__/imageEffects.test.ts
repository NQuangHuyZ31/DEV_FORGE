import { describe, expect, it } from 'vitest'
import type { EditorFilterOptions } from '../types/imageStudio'
import { extractPaletteFromData } from '../utils/colorPalette'
import { buildCanvasFilterString } from '../utils/imageEffects'

const baseOpts: EditorFilterOptions = {
  rotate: 0, flipH: false, flipV: false, cropRatio: 'original', shape: 'none', targetWidth: 0,
  zoom: 100, offsetX: 0, offsetY: 0, effectPreset: 'none',
  brightness: 105, contrast: 120, saturate: 130, grayscale: 0, sepia: 15, hueRotate: 180, blur: 1,
  sharpen: 50, sharpenMode: 'photo', denoise: 'off', vignette: 25,
  watermarkText: '', watermarkPosition: 'bottom-right', watermarkOpacity: 70, watermarkColor: '#ffffff',
}

describe('imageEffects & colorPalette', () => {
  it('builds CSS Canvas filter string including sepia and hue-rotate', () => {
    expect(buildCanvasFilterString(baseOpts)).toBe(
      'brightness(105%) contrast(120%) saturate(130%) grayscale(0%) sepia(15%) hue-rotate(180deg) blur(1px)',
    )
  })

  it('extracts dominant opaque HEX colors from pixel buffer', () => {
    const buf = new Uint8ClampedArray(4 * 8)
    // 2 opaque blue-ish pixels at index 0 and 4
    buf[0] = 24; buf[1] = 120; buf[2] = 240; buf[3] = 255
    buf[16] = 24; buf[17] = 120; buf[18] = 240; buf[19] = 255
    const palette = extractPaletteFromData(buf, 4)
    expect(palette[0]).toBe('#1878f0')
  })
})
