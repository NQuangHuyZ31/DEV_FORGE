export interface RegexMatchItem {
  index: number
  match: string
  groups: string[]
  namedGroups?: Record<string, string>
}

export interface RegexExecutionResult {
  isValid: boolean
  error?: string
  matches: RegexMatchItem[]
  matchCount: number
  replacedOutput?: string
}

export interface RegexMatchItem {
  index: number
  match: string
  groups: string[]
  namedGroups?: Record<string, string>
}

export interface RegexExecutionResult {
  isValid: boolean
  error?: string
  matches: RegexMatchItem[]
  matchCount: number
  replacedOutput?: string
}

/**
 * Execute regex safely on a test string with capture groups & substitution
 */
export function executeRegex(
  pattern: string,
  flags: string,
  testString: string,
  replacementPattern?: string
): RegexExecutionResult {
  if (!pattern) {
    return {
      isValid: true,
      matches: [],
      matchCount: 0,
      replacedOutput: testString,
    }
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
    // If global flag 'g' is active, use matchAll or exec in a loop
    if (flags.includes('g')) {
      const matchIterator = testString.matchAll(regex)
      for (const m of matchIterator) {
        if (m.index === undefined) continue
        const groups = m.slice(1)
        matches.push({
          index: m.index,
          match: m[0],
          groups,
          namedGroups: m.groups ? { ...m.groups } : undefined,
        })
        // Safety bound: prevent catastrophic backtracking infinite loops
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

    let replacedOutput: string | undefined = undefined
    if (replacementPattern !== undefined) {
      replacedOutput = testString.replace(regex, replacementPattern)
    }

    return {
      isValid: true,
      matches,
      matchCount: matches.length,
      replacedOutput,
    }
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
