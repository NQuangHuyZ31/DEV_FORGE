import DOMPurify from 'dompurify'
import { downloadBlob } from '@/core/utils/file'

export function sanitizeDocumentHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
  })
}

export async function importDocxFile(file: File): Promise<string> {
  const mammoth = await import('mammoth')
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.convertToHtml({ arrayBuffer })
  return sanitizeDocumentHtml(result.value || '<p></p>')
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
