const WORD_HIGHLIGHT_MAP: Record<string, string> = {
  yellow: '#fef08a',
  green: '#bbf7d0',
  cyan: '#a5f3fc',
  magenta: '#f5d0fe',
  blue: '#bfdbfe',
  red: '#fecaca',
  darkBlue: '#93c5fd',
  darkCyan: '#67e8f9',
  darkGreen: '#86efac',
  darkMagenta: '#e9d5ff',
  darkRed: '#fca5a5',
  darkYellow: '#fde047',
  darkGray: '#d1d5db',
  lightGray: '#e5e7eb',
}

export interface XmlRunStyle {
  text: string
  color?: string
  highlight?: string
}

export interface XmlParagraphStyle {
  text: string
  align?: 'left' | 'center' | 'right' | 'justify'
  runs: XmlRunStyle[]
}

function getAttr(el: Element | null, name: string): string | null {
  if (!el) return null
  return el.getAttribute(`w:${name}`) ?? el.getAttribute(name)
}

function firstChildByTag(parent: Element | null, localName: string): Element | null {
  if (!parent) return null
  for (let i = 0; i < parent.children.length; i += 1) {
    const child = parent.children[i]
    if (child.localName === localName || child.nodeName === `w:${localName}`) return child
  }
  return null
}

function normalizeHexColor(raw: string | null): string | undefined {
  if (!raw) return undefined
  const clean = raw.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{6}$/.test(clean) && clean.toLowerCase() !== 'auto') {
    return `#${clean.toLowerCase()}`
  }
  return undefined
}

function normalizeAlign(raw: string | null): XmlParagraphStyle['align'] {
  if (raw === 'center' || raw === 'right' || raw === 'left') return raw
  if (raw === 'both' || raw === 'justify') return 'justify'
  return undefined
}

export function normalizeDocxText(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

export function extractXmlParagraphs(xmlContent: string): XmlParagraphStyle[] {
  const parser = new DOMParser()
  const xmlDoc = parser.parseFromString(xmlContent, 'application/xml')
  const pNodes = Array.from(xmlDoc.getElementsByTagName('*')).filter(
    (el) => el.localName === 'p' || el.nodeName === 'w:p',
  )

  const result: XmlParagraphStyle[] = []
  for (const p of pNodes) {
    const pPr = firstChildByTag(p, 'pPr')
    const align = normalizeAlign(getAttr(firstChildByTag(pPr, 'jc'), 'val'))
    const runs: XmlRunStyle[] = []

    for (let i = 0; i < p.children.length; i += 1) {
      const child = p.children[i]
      if (child.localName !== 'r' && child.nodeName !== 'w:r') continue
      const tNodes = Array.from(child.getElementsByTagName('*')).filter(
        (el) => el.localName === 't' || el.nodeName === 'w:t',
      )
      const runText = tNodes.map((t) => t.textContent ?? '').join('')
      if (!runText) continue

      const rPr = firstChildByTag(child, 'rPr')
      const color = normalizeHexColor(getAttr(firstChildByTag(rPr, 'color'), 'val'))
      const hlVal = getAttr(firstChildByTag(rPr, 'highlight'), 'val')
      const shdFill = getAttr(firstChildByTag(rPr, 'shd'), 'fill')
      const highlight = (hlVal ? WORD_HIGHLIGHT_MAP[hlVal] : undefined) ?? normalizeHexColor(shdFill)
      runs.push({ text: runText, color, highlight })
    }

    const fullText = normalizeDocxText(runs.map((r) => r.text).join(''))
    if (!fullText) continue
    result.push({ text: fullText, align, runs: runs.some((r) => r.color || r.highlight) ? runs : [] })
  }
  return result
}
