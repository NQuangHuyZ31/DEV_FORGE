import { describe, it, expect } from 'vitest'
import { buildPatternFromBlocks } from '../utils/regexBuilder'

describe('Regex Builder Utility', () => {
  it('chains multi-block patterns with literal escaping, quantifiers, and anchors', () => {
    const pattern = buildPatternFromBlocks(
      [
        { id: '1', kind: 'literal', value: 'ORD-', quantifier: 'one', group: 'none' },
        { id: '2', kind: 'digits', quantifier: 'exact', min: 4, group: 'named', groupName: 'id' },
        { id: '3', kind: 'literal', value: '-', quantifier: 'one', group: 'none' },
        { id: '4', kind: 'alternation', value: 'US | VN', quantifier: 'one', group: 'capture' },
      ],
      'exact',
    )
    expect(pattern).toBe('^ORD-(?<id>\\d{4})-((?:US|VN))$')
  })

  it('supports negated character classes, lazy quantifiers, and word boundaries', () => {
    const pattern = buildPatternFromBlocks(
      [
        { id: '1', kind: 'charClass', value: '0-9', negated: true, quantifier: 'range', min: 2, max: 5, lazy: true, group: 'none' },
      ],
      'wordBoundary',
    )
    expect(pattern).toBe('\\b[^0-9]{2,5}?\\b')
  })
})
