import type { HttpMethod, HttpRequest, KeyValuePair } from '@/core/types/http'
import type { ParsedCurlRequest, RequestCodeLang } from '../types/apiClient'

const VALID_METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

function tokenizeShell(command: string): string[] {
  const cleaned = command.replace(/\\\r?\n/g, ' ').trim()
  const tokens: string[] = []
  let current = ''
  let quote: '"' | "'" | null = null

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i]
    if (quote) {
      if (ch === '\\' && quote === '"' && i + 1 < cleaned.length) {
        current += cleaned[++i]
      } else if (ch === quote) {
        quote = null
      } else {
        current += ch
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch
    } else if (/\s/.test(ch)) {
      if (current) {
        tokens.push(current)
        current = ''
      }
    } else {
      current += ch
    }
  }
  if (current) tokens.push(current)
  return tokens
}

export function parseCurlCommand(raw: string): ParsedCurlRequest {
  const tokens = tokenizeShell(raw)
  let method: HttpMethod = 'GET'
  let explicitMethod = false
  let url = ''
  const headers: KeyValuePair[] = []
  let bodyContent = ''

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]
    if (tok === 'curl') continue
    if ((tok === '-X' || tok === '--request') && tokens[i + 1]) {
      const m = tokens[++i].toUpperCase() as HttpMethod
      if (VALID_METHODS.includes(m)) {
        method = m
        explicitMethod = true
      }
    } else if ((tok === '-H' || tok === '--header') && tokens[i + 1]) {
      const line = tokens[++i]
      const colonIdx = line.indexOf(':')
      if (colonIdx > 0) {
        headers.push({
          id: `hdr-${headers.length + 1}`,
          key: line.slice(0, colonIdx).trim(),
          value: line.slice(colonIdx + 1).trim(),
          enabled: true,
        })
      }
    } else if (['-d', '--data', '--data-raw', '--data-binary'].includes(tok) && tokens[i + 1]) {
      bodyContent = tokens[++i]
      if (!explicitMethod) method = 'POST'
    } else if (!tok.startsWith('-') && !url) {
      url = tok
    }
  }

  return {
    method,
    url,
    headers,
    bodyType: bodyContent ? 'json' : 'none',
    bodyContent,
  }
}

export function generateRequestSnippet(lang: RequestCodeLang, req: HttpRequest): string {
  const activeHeaders = req.headers.filter((h) => h.enabled && h.key.trim())
  const hasBody = !['GET', 'HEAD'].includes(req.method) && req.bodyType !== 'none' && req.bodyContent.trim()

  if (lang === 'curl') {
    const parts = [`curl -X ${req.method} '${req.url}'`]
    activeHeaders.forEach((h) => parts.push(`  -H '${h.key}: ${h.value}'`))
    if (hasBody) parts.push(`  -d '${req.bodyContent.replace(/'/g, "'\\''")}'`)
    return parts.join(' \\\n')
  }

  const hdrObj = Object.fromEntries(activeHeaders.map((h) => [h.key, h.value]))
  if (lang === 'fetch') {
    const opts = { method: req.method, headers: hdrObj, ...(hasBody ? { body: req.bodyContent } : {}) }
    return `const response = await fetch('${req.url}', ${JSON.stringify(opts, null, 2)});\nconst data = await response.json();`
  }

  if (lang === 'axios') {
    const cfg = { method: req.method, url: req.url, headers: hdrObj, ...(hasBody ? { data: req.bodyContent } : {}) }
    return `const { data } = await axios(${JSON.stringify(cfg, null, 2)});`
  }

  const phpHeaders = activeHeaders.map((h) => `    '${h.key}' => '${h.value}',`).join('\n')
  return `$response = Http::withHeaders([\n${phpHeaders}\n])->${req.method.toLowerCase()}('${req.url}');`
}
