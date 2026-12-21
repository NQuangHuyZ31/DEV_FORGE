import { Base64 } from 'js-base64'
import {
  extractCleanBase64,
  formatEncodedOutput,
  normalizeBase64Input,
  type Base64EncodeOptions,
  type Base64Result,
} from './base64Helpers'

export function hexToBase64(hexInput: string, options: Base64EncodeOptions = {}): Base64Result {
  const cleanHex = hexInput.replace(/[^0-9A-Fa-f]/g, '')
  if (cleanHex === '') return { success: true, result: '' }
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
    return { success: true, result: formatEncodedOutput(Base64.fromUint8Array(bytes, false), options) }
  } catch (err: unknown) {
    return {
      success: false,
      result: '',
      error: err instanceof Error ? err.message : 'Failed to convert Hex to Base64',
    }
  }
}

export function base64ToHex(base64Input: string, spaceDelimited = false): Base64Result {
  const { clean } = extractCleanBase64(base64Input)
  if (clean === '') return { success: true, result: '' }

  const { normalized, error } = normalizeBase64Input(clean, 'auto')
  if (!normalized) return { success: false, result: '', error }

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

export function detectMimeTypeFromBytes(bytes: Uint8Array): string | undefined {
  if (bytes.length < 4) return undefined
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png'
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'image/gif'
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes.length >= 12 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return 'image/webp'
  }
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return 'application/pdf'

  try {
    const prefix = new TextDecoder('utf-8')
      .decode(bytes.slice(0, Math.min(bytes.length, 128)))
      .trim()
      .toLowerCase()
    if (prefix.includes('<svg') || prefix.includes('<?xml')) return 'image/svg+xml'
  } catch {
    // not text
  }
  return undefined
}
