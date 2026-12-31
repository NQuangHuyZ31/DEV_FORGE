// @vitest-environment jsdom
import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { enrichDocxHtmlFormatting } from '../utils/docxFormatEnricher'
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

  it('preserves table, underline, strikethrough, alignment, color, and highlight when sanitizing', () => {
    const html =
      '<p style="text-align: center"><u>Under</u><s>Strike</s><span style="color: #ef4444">Red</span><mark data-color="#fef08a" style="background-color: #fef08a">Mark</mark></p>' +
      '<table><tbody><tr><th>Header</th></tr><tr><td>Cell</td></tr></tbody></table>'
    const clean = sanitizeDocumentHtml(html)
    expect(clean).toContain('text-align: center')
    expect(clean).toContain('<u>Under</u>')
    expect(clean).toContain('<s>Strike</s>')
    expect(clean).toContain('color: #ef4444')
    expect(clean).toContain('data-color="#fef08a"')
    expect(clean).toContain('<table>')
  })

  it('enriches mammoth HTML with alignment, color, and highlight from word/document.xml', async () => {
    const zip = new JSZip()
    zip.file(
      'word/document.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p>
            <w:pPr><w:jc w:val="center"/></w:pPr>
            <w:r>
              <w:rPr><w:color w:val="FF0000"/><w:highlight w:val="yellow"/></w:rPr>
              <w:t>Important</w:t>
            </w:r>
          </w:p>
        </w:body>
      </w:document>`,
    )
    const buffer = await zip.generateAsync({ type: 'arraybuffer' })
    const enriched = await enrichDocxHtmlFormatting(buffer, '<p>Important</p>')
    expect(enriched).toContain('text-align: center')
    expect(enriched).toContain('color: rgb(255, 0, 0)')
    expect(enriched).toContain('data-color="#fef08a"')
  })
})
