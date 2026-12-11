import { Base64 } from 'js-base64'

export type Base64Variant = 'standard' | 'base64url'
export type Base64LineWrap = 0 | 64 | 76

export interface Base64EncodeOptions {
  variant?: Base64Variant
  padding?: boolean
  lineWrap?: Base64LineWrap
}

export interface Base64DecodeOptions {
  variant?: 'auto' | Base64Variant
}

export interface Base64Result {
  success: boolean
  result: string
  error?: string
  detectedMimeType?: string
  isDataUrl?: boolean
}

function formatEncodedOutput(
  standardEncoded: string,
  { variant = 'standard', padding = true, lineWrap = 0 }: Base64EncodeOptions
): string {
  let encoded = standardEncoded
  if (variant === 'base64url') {
    encoded = encoded.replace(/\+/g, '-').replace(/\//g, '_')
  }
  if (!padding) {
    encoded = encoded.replace(/=+$/, '')
  }
  return applyLineWrap(encoded, lineWrap)
}

function normalizeBase64Input(
  clean: string,
  variant: 'auto' | Base64Variant = 'auto'
): { normalized?: string; error?: string } {
  let normalized = clean
  if (
    variant === 'base64url' ||
    (variant === 'auto' && (normalized.includes('-') || normalized.includes('_')))
  ) {
    normalized = normalized.replace(/-/g, '+').replace(/_/g, '/')
  }

  const mod = normalized.length % 4
  if (mod === 2) normalized += '=='
  else if (mod === 3) normalized += '='
  else if (mod === 1) {
    return { error: 'Invalid Base64 format: illegal length (remainder 1)' }
  }

  if (!/^[A-Za-z0-9+/=]+$/.test(normalized)) {
    return { error: 'Invalid Base64 format: contains unsupported characters' }
  }

  return { normalized }
}

/**
 * Clean whitespace and optional Data URL prefixes (e.g. data:image/png;base64,...)
 */
export function extractCleanBase64(input: string): {
  clean: string
  dataUrlMime?: string
  isDataUrl: boolean
} {
  let text = input.trim()
  let dataUrlMime: string | undefined
  let isDataUrl = false

  const dataUrlMatch = text.match(/^data:([^;]+);base64,(.*)$/s)
  if (dataUrlMatch) {
    dataUrlMime = dataUrlMatch[1]
    text = dataUrlMatch[2]
    isDataUrl = true
  }

  const clean = text.replace(/[\r\n\s]/g, '')
  return { clean, dataUrlMime, isDataUrl }
}

/**
 * Apply line wrapping (0, 64, or 76 chars)
 */
export function applyLineWrap(str: string, wrap: number): string {
  if (wrap <= 0 || str.length <= wrap) return str
  const chunks: string[] = []
  for (let i = 0; i < str.length; i += wrap) {
    chunks.push(str.slice(i, i + wrap))
  }
  return chunks.join('\n')
}

/**
 * Safely encode a UTF-8 string to Base64 (Standard or Base64URL) using js-base64
 */
export function encodeBase64Utf8(input: string, options: Base64EncodeOptions = {}): Base64Result {
  if (input === '') {
    return { success: true, result: '' }
  }

  try {
    const encoded = formatEncodedOutput(Base64.encode(input, false), options)
    return { success: true, result: encoded }
  } catch (err: unknown) {
    return {
      success: false,
      result: '',
      error: err instanceof Error ? err.message : 'Failed to encode text to Base64',
    }
  }
}

/**
 * Safely decode a Base64 string to UTF-8 text (handles Standard, Base64URL, and Data URLs)
 */
export function decodeBase64Utf8(input: string, options: Base64DecodeOptions = {}): Base64Result {
  if (input === '') {
    return { success: true, result: '' }
  }

  const { variant = 'auto' } = options
  const { clean, dataUrlMime, isDataUrl } = extractCleanBase64(input)

  if (clean === '') {
    return { success: true, result: '', isDataUrl, detectedMimeType: dataUrlMime }
  }

  const { normalized, error } = normalizeBase64Input(clean, variant)
  if (!normalized) {
    return { success: false, result: '', error }
  }

  try {
    const bytes = Base64.toUint8Array(normalized)
    const detectedMime = dataUrlMime || detectMimeTypeFromBytes(bytes)
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes)

    return {
      success: true,
      result: decoded,
      detectedMimeType: detectedMime,
      isDataUrl,
    }
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err)
    if (errorMsg.includes('URI malformed') || errorMsg.includes('decode') || errorMsg.includes('utf-8')) {
      return {
        success: false,
        result: '',
        error: 'Failed to decode: Content is binary data or not valid UTF-8 text',
      }
    }
    return {
      success: false,
      result: '',
      error: `Invalid Base64 sequence: ${errorMsg}`,
    }
  }
}

/**
 * Convert Hex String to Base64 using js-base64
 */
export function hexToBase64(hexInput: string, options: Base64EncodeOptions = {}): Base64Result {
  const cleanHex = hexInput.replace(/[^0-9A-Fa-f]/g, '')
  if (cleanHex === '') {
    return { success: true, result: '' }
  }

  if (cleanHex.length % 2 !== 0) {
    return {
      success: false,
      result: '',
      error: 'Invalid Hex format: hex string must contain an even number of characters',
    }
  }

  try {
    const bytes = new Uint8Array(cleanHex.length / 2)
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(cleanHex.slice(i * 2, i * 2 + 2), 16)
    }

    const encoded = formatEncodedOutput(Base64.fromUint8Array(bytes, false), options)
    return { success: true, result: encoded }
  } catch (err: unknown) {
    return {
      success: false,
      result: '',
      error: err instanceof Error ? err.message : 'Failed to convert Hex to Base64',
    }
  }
}

/**
 * Convert Base64 to Hex String using js-base64
 */
export function base64ToHex(base64Input: string, spaceDelimited = false): Base64Result {
  const { clean } = extractCleanBase64(base64Input)
  if (clean === '') {
    return { success: true, result: '' }
  }

  const { normalized, error } = normalizeBase64Input(clean, 'auto')
  if (!normalized) {
    return { success: false, result: '', error }
  }

  try {
    const bytes = Base64.toUint8Array(normalized)
    const hexArr = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    return { success: true, result: spaceDelimited ? hexArr.join(' ') : hexArr.join('') }
  } catch (err: unknown) {
    return {
      success: false,
      result: '',
      error: err instanceof Error ? err.message : 'Failed to convert Base64 to Hex',
    }
  }
}

/**
 * Detect file MIME type from raw magic bytes
 */
export function detectMimeTypeFromBytes(bytes: Uint8Array): string | undefined {
  if (bytes.length < 4) return undefined

  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'image/png'
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg'
  }
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
    return 'image/gif'
  }
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes.length >= 12 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp'
  }
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return 'application/pdf'
  }

  try {
    const prefix = new TextDecoder('utf-8')
      .decode(bytes.slice(0, Math.min(bytes.length, 128)))
      .trim()
      .toLowerCase()
    if (prefix.includes('<svg') || prefix.includes('<?xml')) {
      return 'image/svg+xml'
    }
  } catch {
    // not text
  }

  return undefined
}
