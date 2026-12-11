import { describe, expect, it } from 'vitest'
import { encodeBasicAuth, inspectBasicAuth, inspectJwt } from '../utils/tokenInspector'

describe('tokenInspector', () => {
  it('decodes valid JWT header, payload, and expiration status', () => {
    const sample =
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjMiLCJuYW1lIjoiRGV2Rm9yZ2UiLCJleHAiOjE5MDAwMDAwMDB9.sig'

    const validRes = inspectJwt(`Bearer ${sample}`, 1700000000)
    expect(validRes.success).toBe(true)
    expect(validRes.header).toEqual({ alg: 'HS256', typ: 'JWT' })
    expect(validRes.payload).toMatchObject({ sub: '123', name: 'DevForge' })
    expect(validRes.isExpired).toBe(false)

    const expiredRes = inspectJwt(sample, 2000000000)
    expect(expiredRes.success).toBe(true)
    expect(expiredRes.isExpired).toBe(true)
  })

  it('rejects malformed JWT tokens', () => {
    expect(inspectJwt('').success).toBe(false)
    expect(inspectJwt('only.two').success).toBe(false)
  })

  it('encodes and decodes Basic Auth preserving colons in password', () => {
    const encoded = encodeBasicAuth('alice', 'p@ss:word:123')
    expect(encoded.success).toBe(true)

    const decoded = inspectBasicAuth(`Authorization: ${encoded.header}`)
    expect(decoded.success).toBe(true)
    expect(decoded.username).toBe('alice')
    expect(decoded.password).toBe('p@ss:word:123')
  })
})
