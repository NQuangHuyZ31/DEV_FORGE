import { decodeBase64Utf8, encodeBase64Utf8 } from './base64'

export interface JwtInspectResult {
  success: boolean
  header?: Record<string, unknown>
  payload?: Record<string, unknown>
  signature?: string
  issuedAt?: string
  expiresAt?: string
  isExpired?: boolean
  error?: string
}

export interface BasicAuthInspectResult {
  success: boolean
  username?: string
  password?: string
  rawDecoded?: string
  error?: string
}

function formatUnixTimestamp(value: unknown): string | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined
  return new Date(value * 1000).toISOString()
}

export function inspectJwt(rawToken: string, nowSeconds = Math.floor(Date.now() / 1000)): JwtInspectResult {
  const token = rawToken.trim().replace(/^Bearer\s+/i, '')
  if (!token) {
    return { success: false, error: 'Empty JWT token.' }
  }

  const parts = token.split('.')
  if (parts.length !== 3) {
    return { success: false, error: 'Invalid JWT format: expected 3 dot-separated segments (header.payload.signature).' }
  }

  const [headerPart, payloadPart, signature] = parts
  const decodedHeader = decodeBase64Utf8(headerPart, { variant: 'base64url' })
  if (!decodedHeader.success) {
    return { success: false, error: `Invalid JWT header: ${decodedHeader.error}` }
  }

  const decodedPayload = decodeBase64Utf8(payloadPart, { variant: 'base64url' })
  if (!decodedPayload.success) {
    return { success: false, error: `Invalid JWT payload: ${decodedPayload.error}` }
  }

  try {
    const header = JSON.parse(decodedHeader.result) as Record<string, unknown>
    const payload = JSON.parse(decodedPayload.result) as Record<string, unknown>
    const exp = payload.exp
    const iat = payload.iat

    return {
      success: true,
      header,
      payload,
      signature,
      issuedAt: formatUnixTimestamp(iat),
      expiresAt: formatUnixTimestamp(exp),
      isExpired: typeof exp === 'number' ? exp <= nowSeconds : undefined,
    }
  } catch (err: unknown) {
    return {
      success: false,
      error: `Invalid JWT JSON content: ${err instanceof Error ? err.message : String(err)}`,
    }
  }
}

export function inspectBasicAuth(rawHeader: string): BasicAuthInspectResult {
  const cleaned = rawHeader
    .trim()
    .replace(/^Authorization:\s*/i, '')
    .replace(/^Basic\s+/i, '')
    .trim()

  if (!cleaned) {
    return { success: false, error: 'Empty Basic Auth token.' }
  }

  const decoded = decodeBase64Utf8(cleaned, { variant: 'standard' })
  if (!decoded.success) {
    return { success: false, error: decoded.error || 'Invalid Base64 Basic Auth token.' }
  }

  const colonIndex = decoded.result.indexOf(':')
  if (colonIndex === -1) {
    return {
      success: false,
      rawDecoded: decoded.result,
      error: 'Decoded Basic Auth value does not contain a ":" separator (username:password).',
    }
  }

  return {
    success: true,
    username: decoded.result.slice(0, colonIndex),
    password: decoded.result.slice(colonIndex + 1),
    rawDecoded: decoded.result,
  }
}

export function encodeBasicAuth(username: string, password: string): { success: boolean; header: string; error?: string } {
  if (!username && !password) {
    return { success: false, header: '', error: 'Enter a username or password to encode.' }
  }

  const encoded = encodeBase64Utf8(`${username}:${password}`, { variant: 'standard', padding: true })
  if (!encoded.success) {
    return { success: false, header: '', error: encoded.error }
  }

  return { success: true, header: `Basic ${encoded.result}` }
}
