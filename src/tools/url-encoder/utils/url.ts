export type UrlEncodeMode = 'component' | 'full'

export interface UrlResult {
  success: boolean
  result: string
  error?: string
}

export interface UrlEncodeOptions {
  mode?: UrlEncodeMode
  spaceAsPlus?: boolean
}

export interface UrlQueryParam {
  id: string
  key: string
  value: string
}

export interface ParsedUrlDetails {
  valid: boolean
  href?: string
  protocol?: string
  host?: string
  hostname?: string
  port?: string
  pathname?: string
  search?: string
  hash?: string
  origin?: string
  params: UrlQueryParam[]
  error?: string
}

export interface UtmParamsInput {
  baseUrl: string
  source?: string
  medium?: string
  campaign?: string
  term?: string
  content?: string
}

export function encodeUrl(
  input: string,
  modeOrOptions: UrlEncodeMode | UrlEncodeOptions = 'component',
): UrlResult {
  if (input === '') {
    return { success: true, result: '' }
  }

  const opts: UrlEncodeOptions =
    typeof modeOrOptions === 'string' ? { mode: modeOrOptions } : modeOrOptions
  const mode = opts.mode ?? 'component'

  try {
    let encoded = mode === 'component' ? encodeURIComponent(input) : encodeURI(input)
    if (opts.spaceAsPlus && mode === 'component') {
      encoded = encoded.replace(/%20/g, '+')
    }
    return { success: true, result: encoded }
  } catch (err: unknown) {
    return {
      success: false,
      result: '',
      error: err instanceof Error ? err.message : 'Failed to encode URL',
    }
  }
}

export function decodeUrl(
  input: string,
  modeOrOptions: UrlEncodeMode | UrlEncodeOptions = 'component',
): UrlResult {
  if (input === '') {
    return { success: true, result: '' }
  }

  const opts: UrlEncodeOptions =
    typeof modeOrOptions === 'string' ? { mode: modeOrOptions } : modeOrOptions
  const mode = opts.mode ?? 'component'

  try {
    const normalized = opts.spaceAsPlus && mode === 'component' ? input.replace(/\+/g, '%20') : input
    const decoded = mode === 'component' ? decodeURIComponent(normalized) : decodeURI(normalized)
    return { success: true, result: decoded }
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err)
    return {
      success: false,
      result: '',
      error: errorMsg.includes('URI malformed')
        ? 'Invalid URL encoding: contains malformed percent-encoded sequences (e.g., incomplete % sequence)'
        : errorMsg,
    }
  }
}

export function processUrlBatch(
  input: string,
  action: 'encode' | 'decode',
  options: UrlEncodeOptions,
): UrlResult {
  if (input === '') return { success: true, result: '' }
  const lines = input.split(/\r?\n/)
  const out: string[] = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line === '') {
      out.push('')
      continue
    }
    const res = action === 'encode' ? encodeUrl(line, options) : decodeUrl(line, options)
    if (!res.success) {
      return { success: false, result: '', error: `Line ${i + 1}: ${res.error}` }
    }
    out.push(res.result)
  }

  return { success: true, result: out.join('\n') }
}

export function parseUrlDetails(rawUrl: string): ParsedUrlDetails {
  const trimmed = rawUrl.trim()
  if (!trimmed) {
    return { valid: false, params: [], error: 'Enter a URL to parse.' }
  }

  try {
    const parsed = new URL(trimmed)
    const params: UrlQueryParam[] = []
    let idx = 0
    parsed.searchParams.forEach((value, key) => {
      params.push({ id: `param-${idx++}`, key, value })
    })

    return {
      valid: true,
      href: parsed.href,
      protocol: parsed.protocol,
      host: parsed.host,
      hostname: parsed.hostname,
      port: parsed.port,
      pathname: parsed.pathname,
      search: parsed.search,
      hash: parsed.hash,
      origin: parsed.origin,
      params,
    }
  } catch {
    return {
      valid: false,
      params: [],
      error: 'Invalid URL. Include scheme such as https:// (e.g. https://example.com?a=1).',
    }
  }
}

export function buildUrlFromParts(baseHref: string, params: Array<{ key: string; value: string }>): UrlResult {
  try {
    const parsed = new URL(baseHref.trim())
    parsed.search = ''
    for (const p of params) {
      if (p.key.trim() !== '') {
        parsed.searchParams.append(p.key, p.value)
      }
    }
    return { success: true, result: parsed.toString() }
  } catch {
    return { success: false, result: '', error: 'Invalid base URL.' }
  }
}

export function buildUtmUrl(input: UtmParamsInput): UrlResult {
  const trimmed = input.baseUrl.trim()
  if (!trimmed) {
    return { success: false, result: '', error: 'Base URL is required.' }
  }

  try {
    const parsed = new URL(trimmed)
    const entries: Array<[string, string | undefined]> = [
      ['utm_source', input.source],
      ['utm_medium', input.medium],
      ['utm_campaign', input.campaign],
      ['utm_term', input.term],
      ['utm_content', input.content],
    ]

    for (const [key, val] of entries) {
      const clean = val?.trim()
      if (clean) parsed.searchParams.set(key, clean)
      else parsed.searchParams.delete(key)
    }

    return { success: true, result: parsed.toString() }
  } catch {
    return { success: false, result: '', error: 'Invalid Base URL. Include https:// or http://.' }
  }
}
