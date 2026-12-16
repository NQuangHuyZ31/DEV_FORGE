import { describe, expect, it, vi } from 'vitest'
import { assertNotAborted, releaseCanvas, revokeObjectUrl } from '../utils/memoryHelpers'

describe('image-studio memoryHelpers', () => {
  it('resets canvas dimensions to zero to free backing buffers', () => {
    const c1 = { width: 1920, height: 1080 } as HTMLCanvasElement
    const c2 = { width: 800, height: 600 } as HTMLCanvasElement
    releaseCanvas(c1, null, undefined, c2)
    expect(c1.width).toBe(0)
    expect(c1.height).toBe(0)
    expect(c2.width).toBe(0)
    expect(c2.height).toBe(0)
  })

  it('revokes only blob: object URLs', () => {
    const spy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    revokeObjectUrl('blob:https://devforge.app/123')
    revokeObjectUrl('https://devforge.app/logo.png')
    revokeObjectUrl('')
    revokeObjectUrl(null)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy).toHaveBeenCalledWith('blob:https://devforge.app/123')
    spy.mockRestore()
  })

  it('throws AbortError when AbortSignal is aborted', () => {
    const controller = new AbortController()
    expect(() => assertNotAborted(controller.signal)).not.toThrow()
    controller.abort()
    expect(() => assertNotAborted(controller.signal)).toThrow(/Aborted/)
  })
})
