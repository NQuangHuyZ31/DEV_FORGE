import { describe, expect, it } from 'vitest'
import { computeAiInputDimensions, computeTileBoxes, cropNchwToRgba, rgbaToNchwFloat32 } from '../utils/aiTiling'

describe('aiTiling', () => {
  it('clamps oversized images to max 1024px longest side while preserving aspect ratio', () => {
    expect(computeAiInputDimensions(800, 600)).toEqual({ width: 800, height: 600, wasClamped: false })
    expect(computeAiInputDimensions(2048, 1024)).toEqual({ width: 1024, height: 512, wasClamped: true })
  })

  it('splits dimensions into overlapping tile boxes covering the full frame', () => {
    const boxes = computeTileBoxes(200, 150, 128, 8)
    expect(boxes).toHaveLength(4)
    expect(boxes[0]).toMatchObject({ inX: 0, inY: 0, inW: 136, inH: 136, outX: 0, outY: 0, outW: 128, outH: 128, cropLeft: 0, cropTop: 0 })
    expect(boxes[1]).toMatchObject({ inX: 120, inY: 0, inW: 80, inH: 136, outX: 128, outY: 0, outW: 72, outH: 128, cropLeft: 8, cropTop: 0 })
  })

  it('round-trips RGBA to NCHW Float32 and crops back to RGBA', () => {
    const rgba = new Uint8ClampedArray([
      255, 0, 0, 255,
      0, 255, 0, 255,
      0, 0, 255, 255,
      128, 64, 32, 255,
    ])
    const nchw = rgbaToNchwFloat32(rgba, 2, 2)
    expect(nchw).toHaveLength(12)
    const out = cropNchwToRgba(nchw, 2, 2, 1, 1, 1, 1)
    expect(Array.from(out)).toEqual([128, 64, 32, 255])
  })
})
