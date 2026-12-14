import { JSONPath } from 'jsonpath-plus'
import type { HttpResponse } from '@/core/types/http'
import type { ApiAssertionResult, ApiAssertionRule } from '../types/apiClient'

export function evaluateAssertions(
  rules: ApiAssertionRule[],
  response: HttpResponse | null,
): ApiAssertionResult[] {
  if (!response) return []

  return rules
    .filter((r) => r.enabled)
    .map((rule) => {
      if (rule.target === 'status') {
        const expectedCode = Number(rule.expected.trim())
        const passed = Number.isFinite(expectedCode) && response.status === expectedCode
        return {
          id: rule.id,
          label: `Status == ${rule.expected || '?'}`,
          passed,
          actual: String(response.status),
        }
      }

      if (rule.target === 'durationMs') {
        const maxMs = Number(rule.expected.trim())
        const passed = Number.isFinite(maxMs) && response.durationMs <= maxMs
        return {
          id: rule.id,
          label: `Duration <= ${rule.expected || '?'} ms`,
          passed,
          actual: `${response.durationMs} ms`,
        }
      }

      if (rule.target === 'bodyContains') {
        const needle = rule.expected
        const passed = needle !== '' && response.body.includes(needle)
        return {
          id: rule.id,
          label: `Body contains "${needle}"`,
          passed,
          actual: passed ? 'Found' : 'Not found',
        }
      }

      try {
        const parsed = JSON.parse(response.body) as object
        const matches = JSONPath({ path: rule.expected.trim() || '$', json: parsed }) as unknown[]
        const passed = Array.isArray(matches) && matches.length > 0
        return {
          id: rule.id,
          label: `JSONPath ${rule.expected || '$'} exists`,
          passed,
          actual: passed ? `${matches.length} match(es)` : '0 matches',
        }
      } catch {
        return {
          id: rule.id,
          label: `JSONPath ${rule.expected || '$'} exists`,
          passed: false,
          actual: 'Invalid JSON or path',
        }
      }
    })
}
