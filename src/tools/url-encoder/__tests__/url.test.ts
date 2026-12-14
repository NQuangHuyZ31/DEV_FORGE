import { describe, it, expect } from 'vitest'
import { encodeUrl, decodeUrl, processUrlBatch } from '../utils/url'
import { parseUrlDetails, buildUrlFromParts, buildUtmUrl } from '../utils/urlParser'

describe('URL Utilities', () => {
  it('encodes component preserving Unicode (T-07)', () => {
    const text = 'hà nội & sài gòn 🇻🇳'
    const encoded = encodeUrl(text, 'component')
    expect(encoded.success).toBe(true)
    expect(encoded.result).toContain('%26')

    const decoded = decodeUrl(encoded.result, 'component')
    expect(decoded.success).toBe(true)
    expect(decoded.result).toBe(text)
  })

  it('encodes full URL preserving URL delimiters (:/?=)', () => {
    const rawUrl = 'https://devforge.dev/search?q=công cụ'
    const encoded = encodeUrl(rawUrl, 'full')
    expect(encoded.success).toBe(true)
    expect(encoded.result.startsWith('https://devforge.dev/search?q=')).toBe(true)

    const decoded = decodeUrl(encoded.result, 'full')
    expect(decoded.success).toBe(true)
    expect(decoded.result).toBe(rawUrl)
  })

  it('returns clean error for malformed percent-encoding', () => {
    const malformed = 'https://devforge.dev?test=%E0%A4%A'
    const result = decodeUrl(malformed, 'component')
    expect(result.success).toBe(false)
    expect(result.error).toBeDefined()
  })

  it('supports form-urlencoded space (+) in component mode', () => {
    const encoded = encodeUrl('hello world & dev', { mode: 'component', spaceAsPlus: true })
    expect(encoded.success).toBe(true)
    expect(encoded.result).toBe('hello+world+%26+dev')

    const decoded = decodeUrl('hello+world+%26+dev', { mode: 'component', spaceAsPlus: true })
    expect(decoded.success).toBe(true)
    expect(decoded.result).toBe('hello world & dev')
  })

  it('processes batch lines independently', () => {
    const batch = processUrlBatch('hello world\nfoo bar', 'encode', {
      mode: 'component',
      spaceAsPlus: true,
    })
    expect(batch.success).toBe(true)
    expect(batch.result).toBe('hello+world\nfoo+bar')

    const decodedBatch = processUrlBatch('hello+world\nfoo+bar', 'decode', {
      mode: 'component',
      spaceAsPlus: true,
    })
    expect(decodedBatch.success).toBe(true)
    expect(decodedBatch.result).toBe('hello world\nfoo bar')
  })

  it('parses URL details and rebuilds query parameters', () => {
    const parsed = parseUrlDetails('https://example.com:8443/api/items?b=2&a=1#top')
    expect(parsed.valid).toBe(true)
    expect(parsed.protocol).toBe('https:')
    expect(parsed.host).toBe('example.com:8443')
    expect(parsed.pathname).toBe('/api/items')
    expect(parsed.hash).toBe('#top')
    expect(parsed.params).toMatchObject([
      { key: 'b', value: '2' },
      { key: 'a', value: '1' },
    ])

    const rebuilt = buildUrlFromParts(parsed.href ?? '', [
      { key: 'a', value: '1' },
      { key: 'b', value: '2' },
      { key: 'c', value: 'hello world' },
    ])
    expect(rebuilt.success).toBe(true)
    expect(rebuilt.result).toBe('https://example.com:8443/api/items?a=1&b=2&c=hello+world#top')
  })

  it('builds UTM campaign URLs cleanly', () => {
    const utm = buildUtmUrl({
      baseUrl: 'https://devforge.dev/tools?ref=home',
      source: 'newsletter',
      medium: 'email',
      campaign: 'launch_2026',
      term: 'url tool',
      content: 'cta_top',
    })
    expect(utm.success).toBe(true)
    expect(utm.result).toContain('ref=home')
    expect(utm.result).toContain('utm_source=newsletter')
    expect(utm.result).toContain('utm_medium=email')
    expect(utm.result).toContain('utm_campaign=launch_2026')
    expect(utm.result).toContain('utm_term=url+tool')
    expect(utm.result).toContain('utm_content=cta_top')
  })
})
