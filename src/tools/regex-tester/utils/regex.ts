import type { RegexBatchLineResult, RegexExecutionResult, RegexMatchItem } from '../types/regex'

export type { RegexBatchLineResult, RegexExecutionResult, RegexMatchItem } from '../types/regex'

/**
 * Execute regex safely on a test string with capture groups & substitution.
 */
export function executeRegex(
  pattern: string,
  flags: string,
  testString: string,
  replacementPattern?: string,
): RegexExecutionResult {
  if (!pattern) {
    return { isValid: true, matches: [], matchCount: 0, replacedOutput: testString }
  }

  let regex: RegExp
  try {
    regex = new RegExp(pattern, flags)
  } catch (err: unknown) {
    return {
      isValid: false,
      error: err instanceof Error ? err.message : 'Invalid Regular Expression syntax',
      matches: [],
      matchCount: 0,
      replacedOutput: testString,
    }
  }

  const matches: RegexMatchItem[] = []
  try {
    if (flags.includes('g')) {
      for (const m of testString.matchAll(regex)) {
        if (m.index === undefined) continue
        matches.push({
          index: m.index,
          match: m[0],
          groups: m.slice(1),
          namedGroups: m.groups ? { ...m.groups } : undefined,
        })
        if (matches.length >= 1000) break
      }
    } else {
      const m = regex.exec(testString)
      if (m && m.index !== undefined) {
        matches.push({
          index: m.index,
          match: m[0],
          groups: m.slice(1),
          namedGroups: m.groups ? { ...m.groups } : undefined,
        })
      }
    }

    const replacedOutput = replacementPattern !== undefined ? testString.replace(regex, replacementPattern) : undefined
    return { isValid: true, matches, matchCount: matches.length, replacedOutput }
  } catch (err: unknown) {
    return {
      isValid: false,
      error: err instanceof Error ? err.message : 'Error evaluating Regular Expression',
      matches: [],
      matchCount: 0,
      replacedOutput: testString,
    }
  }
}

export function splitWithRegex(pattern: string, flags: string, testString: string): string[] {
  if (!pattern || !testString) return testString ? [testString] : []
  try {
    const cleanFlags = flags.replace(/g/g, '')
    return testString.split(new RegExp(pattern, cleanFlags)).slice(0, 500)
  } catch {
    return []
  }
}

export function runRegexBatch(pattern: string, flags: string, batchInput: string): RegexBatchLineResult[] {
  if (!batchInput.trim()) return []
  const lines = batchInput.split(/\r?\n/)
  let regex: RegExp | null = null
  try {
    if (pattern) regex = new RegExp(pattern, flags)
  } catch {
    return []
  }

  return lines.map((text, idx) => {
    if (!regex || !pattern) return { lineNumber: idx + 1, text, matched: false, matchCount: 0 }
    if (flags.includes('g')) {
      const count = Array.from(text.matchAll(regex)).length
      return { lineNumber: idx + 1, text, matched: count > 0, matchCount: count }
    }
    const matched = regex.test(text)
    return { lineNumber: idx + 1, text, matched, matchCount: matched ? 1 : 0 }
  })
}
