import { Base64 } from 'js-base64'
import {
  extractCleanBase64,
  formatEncodedOutput,
  normalizeBase64Input,
  type Base64DecodeOptions,
  type Base64EncodeOptions,
  type Base64Result,
} from './base64Helpers'
import { detectMimeTypeFromBytes } from './base64HexMime'

export * from './base64Helpers'
export * from './base64HexMime'

export function encodeBase64Utf8(input: string, options: Base64EncodeOptions = {}): Base64Result {
  if (input === '') return { success: true, result: '' }
  try {
    return { success: true, result: formatEncodedOutput(Base64.encode(input, false), options) }
  } catch (err: unknown) {
    return {
      success: false,
      result: '',
      error: err instanceof Error ? err.message : 'Failed to encode text to Base64',
    }
  }
}

export function decodeBase64Utf8(input: string, options: Base64DecodeOptions = {}): Base64Result {
  if (input === '') return { success: true, result: '' }
  const { variant = 'auto' } = options
  const { clean, dataUrlMime, isDataUrl } = extractCleanBase64(input)
  if (clean === '') return { success: true, result: '', isDataUrl, detectedMimeType: dataUrlMime }

  const { normalized, error } = normalizeBase64Input(clean, variant)
  if (!normalized) return { success: false, result: '', error }

  try {
    const bytes = Base64.toUint8Array(normalized)
    const detectedMime = dataUrlMime || detectMimeTypeFromBytes(bytes)
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    return { success: true, result: decoded, detectedMimeType: detectedMime, isDataUrl }
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err)
    if (errorMsg.includes('URI malformed') || errorMsg.includes('decode') || errorMsg.includes('utf-8')) {
      return {
        success: false,
        result: '',
        error: 'Failed to decode: Content is binary data or not valid UTF-8 text',
      }
    }
    return { success: false, result: '', error: `Invalid Base64 sequence: ${errorMsg}` }
  }
}
