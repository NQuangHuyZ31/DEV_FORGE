// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { sanitizeDocumentHtml, stripHtmlPreview } from '../utils/docxIo'

describe('docxIo helpers', () => {
  it('sanitizes dangerous scripts while preserving safe formatting', () => {
    const dirty = '<h1>Title</h1><p><strong>Bold</strong></p><script>alert(1)</script><img src=x onerror=alert(2) />'
    const clean = sanitizeDocumentHtml(dirty)
    expect(clean).toContain('<h1>Title</h1>')
    expect(clean).toContain('<strong>Bold</strong>')
    expect(clean).not.toContain('<script')
    expect(clean).not.toContain('onerror')
  })

  it('strips html tags for note list preview text', () => {
    expect(stripHtmlPreview('<h1>Hello</h1><p>World   test</p>')).toBe('Hello World test')
    expect(stripHtmlPreview('<p></p>')).toBe('')
  })
})
