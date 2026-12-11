// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { downloadBlob, readTextFile } from '../file'

describe('Core File Utilities', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('triggers download via object URL and revokes it immediately', () => {
    const createUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url')
    const revokeUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    downloadBlob('{"ok":true}', 'sample.json', 'application/json')

    expect(createUrlSpy).toHaveBeenCalledTimes(1)
    expect(clickSpy).toHaveBeenCalledTimes(1)
    expect(revokeUrlSpy).toHaveBeenCalledWith('blob:mock-url')
  })

  it('reads text content from a File object', async () => {
    const file = new File(['hello devforge'], 'note.txt', { type: 'text/plain' })
    const content = await readTextFile(file)
    expect(content).toBe('hello devforge')
  })
})
