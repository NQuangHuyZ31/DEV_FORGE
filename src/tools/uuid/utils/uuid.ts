import {
  MAX as UUID_MAX,
  NIL as UUID_NIL,
  parse as uuidParse,
  v1 as uuidV1,
  v3 as uuidV3,
  v4 as uuidV4,
  v5 as uuidV5,
  v7 as uuidV7,
  validate as uuidValidate,
  version as uuidVersion,
} from 'uuid'
import { decodeTime, ulid } from 'ulid'
import { nanoid } from 'nanoid'

export type IdType = 'v4' | 'v7' | 'v1' | 'ulid' | 'nanoid' | 'nil' | 'max'

export interface UuidOptions {
  uppercase?: boolean
  hyphens?: boolean
  nanoLength?: number
}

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

export const UUID_NAMESPACES: Record<'DNS' | 'URL' | 'OID' | 'X500', string> = {
  DNS: uuidV5.DNS,
  URL: uuidV5.URL,
  OID: '6ba7b812-9dad-11d1-80b4-00c04fd430c8',
  X500: '6ba7b814-9dad-11d1-80b4-00c04fd430c8',
}

function formatUuidOutput(raw: string, { uppercase = false, hyphens = true }: UuidOptions): string {
  let out = hyphens ? raw : raw.replace(/-/g, '')
  if (uppercase) out = out.toUpperCase()
  return out
}

export function generateUuidV4(options: UuidOptions = {}): string {
  return formatUuidOutput(uuidV4(), options)
}

export function generateUuids(count: number, options: UuidOptions = {}): string[] {
  return generateIdBatch(count, 'v4', options)
}

export function generateId(type: IdType, options: UuidOptions = {}): string {
  switch (type) {
    case 'v4':
      return formatUuidOutput(uuidV4(), options)
    case 'v7':
      return formatUuidOutput(uuidV7(), options)
    case 'v1':
      return formatUuidOutput(uuidV1(), options)
    case 'nil':
      return formatUuidOutput(UUID_NIL, options)
    case 'max':
      return formatUuidOutput(UUID_MAX, options)
    case 'ulid': {
      const val = ulid()
      return options.uppercase === false ? val.toLowerCase() : val
    }
    case 'nanoid': {
      const len = Math.max(6, Math.min(64, Math.floor(options.nanoLength ?? 21)))
      return nanoid(len)
    }
  }
}

export function generateIdBatch(count: number, type: IdType, options: UuidOptions = {}): string[] {
  const safeCount = Math.max(1, Math.min(100, Math.floor(count)))
  return Array.from({ length: safeCount }, () => generateId(type, options))
}

function extractUuidV7Timestamp(bytes: Uint8Array): number {
  let ms = 0
  for (let i = 0; i < 6; i++) {
    ms = ms * 256 + bytes[i]
  }
  return ms
}

function extractUuidV1Timestamp(bytes: Uint8Array): number {
  const timeLow =
    ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0
  const timeMid = ((bytes[4] << 8) | bytes[5]) >>> 0
  const timeHi = (((bytes[6] & 0x0f) << 8) | bytes[7]) >>> 0
  const ticks = BigInt(timeLow) + (BigInt(timeMid) << 32n) + (BigInt(timeHi) << 48n)
  const gregorianOffset = 122192928000000000n
  return Number((ticks - gregorianOffset) / 10000n)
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
  if (!trimmed) {
    return { valid: false, error: 'Enter a UUID or ULID string to inspect.' }
  }

  // Check ULID (26 Crockford base32 chars)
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

  // Normalize 32-char hex UUID without hyphens
  const candidate = /^[0-9a-f]{32}$/i.test(trimmed)
    ? `${trimmed.slice(0, 8)}-${trimmed.slice(8, 12)}-${trimmed.slice(12, 16)}-${trimmed.slice(16, 20)}-${trimmed.slice(20, 32)}`
    : trimmed

  if (!uuidValidate(candidate)) {
    return { valid: false, error: 'Invalid UUID or ULID format.' }
  }

  const normalized = candidate.toLowerCase()
  const bytes = uuidParse(normalized)
  const bytesHex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(' ')

  if (normalized === UUID_NIL) {
    return { valid: true, kind: 'UUID', normalized, versionLabel: 'NIL (All Zeros)', variant: 'Special', bytesHex }
  }
  if (normalized === UUID_MAX) {
    return { valid: true, kind: 'UUID', normalized, versionLabel: 'MAX (All Ones)', variant: 'Special', bytesHex }
  }

  const ver = uuidVersion(normalized)
  let timestampMs: number | undefined
  if (ver === 7) timestampMs = extractUuidV7Timestamp(bytes)
  else if (ver === 1) timestampMs = extractUuidV1Timestamp(bytes)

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

export function generateNamespaceUuid(
  version: 'v3' | 'v5',
  namespaceUuid: string,
  name: string,
  options: UuidOptions = {},
): { success: boolean; result: string; error?: string } {
  const ns = namespaceUuid.trim()
  if (!uuidValidate(ns)) {
    return { success: false, result: '', error: 'Namespace must be a valid UUID.' }
  }
  if (!name) {
    return { success: false, result: '', error: 'Enter a name string to hash.' }
  }

  const raw = version === 'v3' ? uuidV3(name, ns) : uuidV5(name, ns)
  return { success: true, result: formatUuidOutput(raw, options) }
}
