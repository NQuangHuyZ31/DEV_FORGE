import { extractXmlParagraphs, normalizeDocxText, type XmlRunStyle } from './docxXmlStyles'

function applyRunStylesToElement(doc: Document, el: Element, runs: XmlRunStyle[]): void {
  if (runs.length === 0) return

  const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const textNodes: Text[] = []
  let current = walker.nextNode()
  while (current) {
    if (current.textContent) textNodes.push(current as Text)
    current = walker.nextNode()
  }

  let runIdx = 0
  for (const node of textNodes) {
    const content = node.textContent ?? ''
    if (!content.trim() || runIdx >= runs.length) continue

    const fragment = doc.createDocumentFragment()
    let cursor = 0

    while (cursor < content.length && runIdx < runs.length) {
      const run = runs[runIdx]
      const needle = run.text
      const foundAt = content.indexOf(needle, cursor)
      if (foundAt === -1) break

      if (foundAt > cursor) {
        fragment.appendChild(doc.createTextNode(content.slice(cursor, foundAt)))
      }

      let wrapped: Node = doc.createTextNode(needle)
      if (run.color) {
        const span = doc.createElement('span')
        span.style.color = run.color
        span.appendChild(wrapped)
        wrapped = span
      }
      if (run.highlight) {
        const mark = doc.createElement('mark')
        mark.setAttribute('data-color', run.highlight)
        mark.style.backgroundColor = run.highlight
        mark.appendChild(wrapped)
        wrapped = mark
      }
      fragment.appendChild(wrapped)
      cursor = foundAt + needle.length
      runIdx += 1
    }

    if (cursor > 0) {
      if (cursor < content.length) {
        fragment.appendChild(doc.createTextNode(content.slice(cursor)))
      }
      node.parentNode?.replaceChild(fragment, node)
    }
  }
}

export async function enrichDocxHtmlFormatting(arrayBuffer: ArrayBuffer, mammothHtml: string): Promise<string> {
  try {
    const JSZip = (await import('jszip')).default
    const zip = await JSZip.loadAsync(arrayBuffer)
    const documentXml = await zip.file('word/document.xml')?.async('string')
    if (!documentXml) return mammothHtml

    const xmlParagraphs = extractXmlParagraphs(documentXml)
    if (xmlParagraphs.length === 0) return mammothHtml

    const parser = new DOMParser()
    const htmlDoc = parser.parseFromString(mammothHtml, 'text/html')
    const blocks = Array.from(htmlDoc.body.querySelectorAll('p, h1, h2, h3, h4, h5, h6, blockquote, li'))

    let xmlCursor = 0
    for (const block of blocks) {
      const blockText = normalizeDocxText(block.textContent ?? '')
      if (!blockText) continue

      let matchedIdx = -1
      const searchLimit = Math.min(xmlParagraphs.length, xmlCursor + 8)
      for (let i = xmlCursor; i < searchLimit; i += 1) {
        if (
          xmlParagraphs[i].text === blockText ||
          xmlParagraphs[i].text.includes(blockText) ||
          blockText.includes(xmlParagraphs[i].text)
        ) {
          matchedIdx = i
          break
        }
      }
      if (matchedIdx === -1) continue

      const match = xmlParagraphs[matchedIdx]
      xmlCursor = matchedIdx + 1

      if (match.align) {
        ;(block as HTMLElement).style.textAlign = match.align
      }
      if (match.runs.length > 0) {
        applyRunStylesToElement(htmlDoc, block, match.runs)
      }
    }

    return htmlDoc.body.innerHTML
  } catch {
    return mammothHtml
  }
}
