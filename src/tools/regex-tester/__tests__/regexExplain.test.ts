import { describe, it, expect } from 'vitest'
import { explainRegex, generateRegexSnippet } from '../utils/regexExplain'

describe('Regex Explain & Codegen Utilities', () => {
  it('explains anchors, escapes, character classes, groups, and quantifiers', () => {
    const tokens = explainRegex('^([a-z]+)\\d{2,4}$')
    expect(tokens.some((t) => t.token === '^' && t.kind === 'anchor')).toBe(true)
    expect(tokens.some((t) => t.token === '[a-z]' && t.kind === 'charClass')).toBe(true)
    expect(tokens.some((t) => t.token === '\\d' && t.kind === 'escape')).toBe(true)
    expect(tokens.some((t) => t.token === '{2,4}' && t.kind === 'quantifier')).toBe(true)
    expect(tokens.some((t) => t.token === '$' && t.kind === 'anchor')).toBe(true)
  })

  it('generates snippets for TypeScript, PHP, Python, and Go', () => {
    const ts = generateRegexSnippet('typescript', '\\d+', 'gi', 'abc 123')
    expect(ts).toContain('matchAll')

    const php = generateRegexSnippet('php', '\\d+', 'gi', 'abc 123')
    expect(php).toContain('preg_match_all')
    expect(php).not.toContain('~g')

    const py = generateRegexSnippet('python', '\\d+', 'im', 'abc 123')
    expect(py).toContain('re.IGNORECASE | re.MULTILINE')

    const go = generateRegexSnippet('go', '\\d+', 'i', 'abc 123')
    expect(go).toContain('(?i)\\d+')
  })
})
