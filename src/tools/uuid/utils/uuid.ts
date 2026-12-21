import {
  MAX as UUID_MAX,
  NIL as UUID_NIL,
  v1 as uuidV1,
  v3 as uuidV3,
  v4 as uuidV4,
  v5 as uuidV5,
  v7 as uuidV7,
  validate as uuidValidate,
} from 'uuid'
import { ulid } from 'ulid'
import { nanoid } from 'nanoid'

export * from './uuidInspector'

export type IdType = 'v4' | 'v7' | 'v1' | 'ulid' | 'nanoid' | 'nil' | 'max'

export interface UuidOptions {
  uppercase?: boolean
  hyphens?: boolean
  nanoLength?: number
}

function formatUuidOutput(raw: string, { uppercase = false, hyphens = true }: UuidOptions): string {
  const out = hyphens ? raw : raw.replace(/-/g, '')
  return uppercase ? out.toUpperCase() : out
}

export function generateUuidV4(options: UuidOptions = {}): string {
  return formatUuidOutput(uuidV4(), options)
}

export function generateUuids(count: number, options: UuidOptions = {}): string[] {
  return generateIdBatch(count, 'v4', options)
}

export function generateId(type: IdType, options: UuidOptions = {}): string {
  switch (type) {
    case 'v4': return formatUuidOutput(uuidV4(), options)
    case 'v7': return formatUuidOutput(uuidV7(), options)
    case 'v1': return formatUuidOutput(uuidV1(), options)
    case 'nil': return formatUuidOutput(UUID_NIL, options)
    case 'max': return formatUuidOutput(UUID_MAX, options)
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

export function generateNamespaceUuid(
  version: 'v3' | 'v5',
  namespaceUuid: string,
  name: string,
  options: UuidOptions = {},
): { success: boolean; result: string; error?: string } {
  const ns = namespaceUuid.trim()
  if (!uuidValidate(ns)) return { success: false, result: '', error: 'Namespace must be a valid UUID.' }
  if (!name) return { success: false, result: '', error: 'Enter a name string to hash.' }

  const raw = version === 'v3' ? uuidV3(name, ns) : uuidV5(name, ns)
  return { success: true, result: formatUuidOutput(raw, options) }
}
