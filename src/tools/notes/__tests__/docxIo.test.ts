// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { isValidImageUrl, sanitizeDocumentHtml, stripHtmlPreview } from '../utils/docxIo'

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

  it('validates image URLs and preserves base64 image tags when sanitizing', () => {
    expect(isValidImageUrl('https://example.com/photo.png')).toBe(true)
    expect(isValidImageUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true)
    expect(isValidImageUrl('javascript:alert(1)')).toBe(false)

    const sanitized = sanitizeDocumentHtml('<p><img src="data:image/png;base64,iVBORw0KGgo=" alt="pic" /></p>')
    expect(sanitized).toContain('data:image/png;base64,iVBORw0KGgo=')
  })
})
