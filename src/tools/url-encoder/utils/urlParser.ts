import type { ParsedUrlDetails, UrlQueryParam, UrlResult, UtmParamsInput } from '../types/url'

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
