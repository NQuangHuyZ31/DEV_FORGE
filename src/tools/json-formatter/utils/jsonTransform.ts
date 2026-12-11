import { jsonrepair } from 'jsonrepair'
import type { IndentOption } from '@/tools/json-formatter/utils/json'

export interface TransformResult {
  success: boolean
  result: string
  error?: string
}

export type SortDirection = 'asc' | 'desc'

function stringifyWithIndent(value: unknown, indent: IndentOption): string {
  return indent === 'minified'
    ? JSON.stringify(value)
    : JSON.stringify(value, null, indent)
}

function sortKeysDeep(value: unknown, direction: SortDirection): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => sortKeysDeep(item, direction))
  }

  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
      direction === 'asc' ? a.localeCompare(b) : b.localeCompare(a),
    )
    const sorted: Record<string, unknown> = {}
    for (const [key, val] of entries) {
      sorted[key] = sortKeysDeep(val, direction)
    }
    return sorted
  }

  return value
}

export function repairJsonText(raw: string, indent: IndentOption = 2): TransformResult {
  if (!raw.trim()) {
    return { success: false, result: raw, error: 'Empty JSON input' }
  }

  try {
    const repaired = jsonrepair(raw)
    const parsed: unknown = JSON.parse(repaired)
    return { success: true, result: stringifyWithIndent(parsed, indent) }
  } catch (err: unknown) {
    return {
      success: false,
      result: raw,
      error: err instanceof Error ? err.message : String(err),
    }
  }
}

export function sortJsonKeys(
  raw: string,
  direction: SortDirection = 'asc',
  indent: IndentOption = 2,
): TransformResult {
  if (!raw.trim()) {
    return { success: false, result: raw, error: 'Empty JSON input' }
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    const sorted = sortKeysDeep(parsed, direction)
    return { success: true, result: stringifyWithIndent(sorted, indent) }
  } catch (err: unknown) {
    return {
      success: false,
      result: raw,
      error: err instanceof Error ? err.message : String(err),
    }
  }
}

export function escapeJsonString(raw: string): TransformResult {
  if (!raw.trim()) {
    return { success: false, result: raw, error: 'Empty input to escape' }
  }

  return { success: true, result: JSON.stringify(raw) }
}

export function unescapeJsonString(raw: string): TransformResult {
  if (!raw.trim()) {
    return { success: false, result: raw, error: 'Empty input to unescape' }
  }

  let current = raw.trim()
  for (let layer = 0; layer < 5; layer++) {
    if (current.startsWith('"') && current.endsWith('"')) {
      try {
        const parsed: unknown = JSON.parse(current)
        if (typeof parsed === 'string') {
          current = parsed
          continue
        }
      } catch {
        break
      }
    }

    if (current.includes('\\"') || current.includes('\\n') || current.includes('\\t')) {
      try {
        const wrapped: unknown = JSON.parse(`"${current.replace(/^"|"$/g, '')}"`)
        if (typeof wrapped === 'string' && wrapped !== current) {
          current = wrapped
          continue
        }
      } catch {
        break
      }
    }

    break
  }

  return { success: true, result: current }
}
