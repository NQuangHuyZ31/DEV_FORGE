import { dump as dumpYaml, load as loadYaml } from 'js-yaml'
import { XMLBuilder, XMLParser } from 'fast-xml-parser'
import Papa from 'papaparse'

export type DataFormat = 'json' | 'yaml' | 'xml' | 'csv'

export interface ConvertResult {
  success: boolean
  result: string
  error?: string
}

function flattenRecord(obj: Record<string, unknown>, prefix = ''): Record<string, string | number | boolean | null> {
  const out: Record<string, string | number | boolean | null> = {}
  for (const [key, val] of Object.entries(obj)) {
    const nextKey = prefix ? `${prefix}.${key}` : key
    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      Object.assign(out, flattenRecord(val as Record<string, unknown>, nextKey))
    } else if (Array.isArray(val)) {
      out[nextKey] = JSON.stringify(val)
    } else if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean' || val === null) {
      out[nextKey] = val
    } else {
      out[nextKey] = String(val)
    }
  }
  return out
}

function parseInput(raw: string, from: DataFormat): unknown {
  switch (from) {
    case 'json':
      return JSON.parse(raw)
    case 'yaml':
      return loadYaml(raw)
    case 'xml': {
      const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' })
      return parser.parse(raw)
    }
    case 'csv': {
      const parsed = Papa.parse<Record<string, string>>(raw.trim(), {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: true,
      })
      if (parsed.errors.length > 0) {
        throw new Error(parsed.errors[0].message)
      }
      return parsed.data
    }
  }
}

function serializeOutput(data: unknown, to: DataFormat): string {
  switch (to) {
    case 'json':
      return JSON.stringify(data, null, 2)
    case 'yaml':
      return dumpYaml(data, { indent: 2, noRefs: true })
    case 'xml': {
      const builder = new XMLBuilder({ ignoreAttributes: false, format: true, indentBy: '  ' })
      const wrapped = Array.isArray(data)
        ? { root: { item: data } }
        : data !== null && typeof data === 'object' && Object.keys(data as object).length === 1
          ? data
          : { root: data }
      return String(builder.build(wrapped)).trim()
    }
    case 'csv': {
      const rows = Array.isArray(data) ? data : [data]
      const normalized = rows.map((row) =>
        row !== null && typeof row === 'object' && !Array.isArray(row)
          ? flattenRecord(row as Record<string, unknown>)
          : { value: row },
      )
      return Papa.unparse(normalized)
    }
  }
}

export function convertDataFormat(raw: string, from: DataFormat, to: DataFormat): ConvertResult {
  if (!raw.trim()) {
    return { success: false, result: '', error: `Empty ${from.toUpperCase()} input.` }
  }

  try {
    const parsed = parseInput(raw, from)
    return { success: true, result: serializeOutput(parsed, to) }
  } catch (err: unknown) {
    return {
      success: false,
      result: '',
      error: err instanceof Error ? err.message : String(err),
    }
  }
}
