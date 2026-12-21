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

export function applyLineWrap(str: string, wrap: number): string {
  if (wrap <= 0 || str.length <= wrap) return str
  const chunks: string[] = []
  for (let i = 0; i < str.length; i += wrap) {
    chunks.push(str.slice(i, i + wrap))
  }
  return chunks.join('\n')
}

export function formatEncodedOutput(
  standardEncoded: string,
  { variant = 'standard', padding = true, lineWrap = 0 }: Base64EncodeOptions,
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

export function normalizeBase64Input(
  clean: string,
  variant: 'auto' | Base64Variant = 'auto',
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
