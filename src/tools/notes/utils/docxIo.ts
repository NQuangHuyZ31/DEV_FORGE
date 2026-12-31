import DOMPurify from 'dompurify'
import { downloadBlob } from '@/core/utils/file'
import { enrichDocxHtmlFormatting } from './docxFormatEnricher'

const DOCX_STYLE_MAP = [
  'u => u',
  'strike => s',
  "p[style-name='Title'] => h1:fresh",
  "p[style-name='Subtitle'] => h2:fresh",
  "p[style-name='Quote'] => blockquote:fresh",
  "p[style-name='Intense Quote'] => blockquote:fresh",
]

export function sanitizeDocumentHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['data-color'],
  })
}

export async function importDocxFile(file: File): Promise<string> {
  const mammoth = await import('mammoth')
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.convertToHtml({ arrayBuffer }, { styleMap: DOCX_STYLE_MAP })
  const enriched = await enrichDocxHtmlFormatting(arrayBuffer, result.value || '<p></p>')
  return sanitizeDocumentHtml(enriched)
}

export function exportDocumentToHtml(html: string, filename: string): void {
  const safeBody = sanitizeDocumentHtml(html)
  const title = filename.replace(/[<>&"]/g, '')
  const doc = `<!doctype html><html lang="vi"><head><meta charset="utf-8" /><title>${title}</title><style>body{font-family:system-ui,-apple-system,sans-serif;max-width:820px;margin:2rem auto;padding:0 1rem;line-height:1.65;color:#1f2937}table{border-collapse:collapse;width:100%}td,th{border:1px solid #d1d5db;padding:6px 10px}blockquote{border-left:3px solid #cbd5e1;padding-left:1rem;color:#475569}</style></head><body>${safeBody}</body></html>`
  const name = filename.endsWith('.html') ? filename : `${filename}.html`
  downloadBlob(doc, name, 'text/html;charset=utf-8')
}

export function stripHtmlPreview(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

export function isValidImageUrl(url: string): boolean {
  const trimmed = url.trim()
  if (trimmed === '') return false
  if (trimmed.startsWith('data:image/')) return true
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export async function compressImageToDataUrl(file: File, maxWidth = 1000, quality = 0.82): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error('Failed to read image file'))
    reader.readAsDataURL(file)
  })

  if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
    return dataUrl
  }

  return new Promise<string>((resolve) => {
    const img = new window.Image()
    img.onload = () => {
      const scale = img.width > maxWidth ? maxWidth / img.width : 1
      const width = Math.max(1, Math.round(img.width * scale))
      const height = Math.max(1, Math.round(img.height * scale))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve(dataUrl)
        return
      }
      ctx.drawImage(img, 0, 0, width, height)
      const mime = file.type === 'image/png' ? 'image/webp' : 'image/jpeg'
      resolve(canvas.toDataURL(mime, quality))
    }
    img.onerror = () => resolve(dataUrl)
    img.src = dataUrl
  })
}
