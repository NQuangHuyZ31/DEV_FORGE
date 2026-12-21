import {
  MAX as UUID_MAX,
  NIL as UUID_NIL,
  parse as uuidParse,
  validate as uuidValidate,
  version as uuidVersion,
} from 'uuid'
import { decodeTime } from 'ulid'

export interface IdInspectResult {
  valid: boolean
  kind?: 'UUID' | 'ULID'
  normalized?: string
  versionLabel?: string
  variant?: string
  timestampMs?: number
  timestampIso?: string
  bytesHex?: string
  error?: string
}

function extractUuidV7Timestamp(bytes: Uint8Array): number {
  let ms = 0
  for (let i = 0; i < 6; i++) {
    ms = ms * 256 + bytes[i]
  }
  return ms
}

function extractUuidV1Timestamp(bytes: Uint8Array): number {
  const timeLow = ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0
  const timeMid = ((bytes[4] << 8) | bytes[5]) >>> 0
  const timeHi = (((bytes[6] & 0x0f) << 8) | bytes[7]) >>> 0
  const ticks = BigInt(timeLow) + (BigInt(timeMid) << 32n) + (BigInt(timeHi) << 48n)
  return Number((ticks - 122192928000000000n) / 10000n)
}

function detectUuidVariant(bytes: Uint8Array): string {
  const byte8 = bytes[8]
  if ((byte8 & 0x80) === 0) return 'NCS (0xxx)'
  if ((byte8 & 0xc0) === 0x80) return 'RFC 4122 / 9562 (10xx)'
  if ((byte8 & 0xe0) === 0xc0) return 'Microsoft GUID (110x)'
  return 'Reserved (111x)'
}

export function inspectId(rawInput: string): IdInspectResult {
  const trimmed = rawInput.trim()
  if (!trimmed) return { valid: false, error: 'Enter a UUID or ULID string to inspect.' }

  if (/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i.test(trimmed)) {
    const upper = trimmed.toUpperCase()
    const ts = decodeTime(upper)
    return {
      valid: true,
      kind: 'ULID',
      normalized: upper,
      versionLabel: 'ULID (128-bit sortable)',
      variant: 'Crockford Base32',
      timestampMs: ts,
      timestampIso: new Date(ts).toISOString(),
    }
  }

  const candidate = /^[0-9a-f]{32}$/i.test(trimmed)
    ? `${trimmed.slice(0, 8)}-${trimmed.slice(8, 12)}-${trimmed.slice(12, 16)}-${trimmed.slice(16, 20)}-${trimmed.slice(20, 32)}`
    : trimmed

  if (!uuidValidate(candidate)) return { valid: false, error: 'Invalid UUID or ULID format.' }

  const normalized = candidate.toLowerCase()
  const bytes = uuidParse(normalized)
  const bytesHex = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join(' ')

  if (normalized === UUID_NIL) {
    return { valid: true, kind: 'UUID', normalized, versionLabel: 'NIL (All Zeros)', variant: 'Special', bytesHex }
  }
  if (normalized === UUID_MAX) {
    return { valid: true, kind: 'UUID', normalized, versionLabel: 'MAX (All Ones)', variant: 'Special', bytesHex }
  }

  const ver = uuidVersion(normalized)
  const timestampMs = ver === 7 ? extractUuidV7Timestamp(bytes) : ver === 1 ? extractUuidV1Timestamp(bytes) : undefined

  return {
    valid: true,
    kind: 'UUID',
    normalized,
    versionLabel: `UUID v${ver}`,
    variant: detectUuidVariant(bytes),
    timestampMs,
    timestampIso: timestampMs !== undefined ? new Date(timestampMs).toISOString() : undefined,
    bytesHex,
  }
}
