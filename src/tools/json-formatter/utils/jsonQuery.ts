import { JSONPath } from 'jsonpath-plus'

export interface JsonQueryResult {
  success: boolean
  count: number
  formatted: string
  error?: string
}

export function runJsonPathQuery(rawJson: string, expression: string): JsonQueryResult {
  if (!rawJson.trim()) {
    return { success: false, count: 0, formatted: '', error: 'Empty JSON input.' }
  }

  const trimmedExpr = expression.trim()
  if (!trimmedExpr) {
    return { success: false, count: 0, formatted: '', error: 'Enter a JSONPath expression (e.g. $.*).' }
  }

  try {
    const parsed = JSON.parse(rawJson) as object
    const rawMatches: unknown = JSONPath({
      path: trimmedExpr,
      json: parsed,
      wrap: true,
    })
    const matches = Array.isArray(rawMatches) ? rawMatches : [rawMatches]

    return {
      success: true,
      count: matches.length,
      formatted: JSON.stringify(matches, null, 2),
    }
  } catch (err: unknown) {
    return {
      success: false,
      count: 0,
      formatted: '',
      error: err instanceof Error ? err.message : String(err),
    }
  }
}
