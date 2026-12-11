// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { getStorageItem, setStorageItem } from '../storage'

describe('Core Storage Utilities', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('reads and writes localStorage values safely', () => {
    expect(getStorageItem('missing_key', 'default')).toBe('default')

    setStorageItem('devforge_theme', 'dark')
    expect(getStorageItem('devforge_theme')).toBe('dark')
  })

  it('returns fallback and does not throw when localStorage fails', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })

    expect(getStorageItem('any', 'fallback')).toBe('fallback')
    expect(() => setStorageItem('any', 'value')).not.toThrow()
  })
})
