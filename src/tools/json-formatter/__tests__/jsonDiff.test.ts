import { describe, expect, it } from 'vitest'
import { compareJson } from '../utils/jsonDiff'

describe('jsonDiff', () => {
  it('detects added and removed lines between two JSON objects', () => {
    const left = '{"a": 1, "b": "old"}'
    const right = '{"a": 1, "b": "new", "c": true}'

    const result = compareJson(left, right)
    expect(result.valid).toBe(true)
    expect(result.stats.addedLines).toBeGreaterThan(0)
    expect(result.stats.removedLines).toBeGreaterThan(0)
  })

  it('treats objects with reordered keys as structurally identical', () => {
    const left = '{"a": 1, "b": 2}'
    const right = '{"b": 2, "a": 1}'

    const result = compareJson(left, right)
    expect(result.valid).toBe(true)
    expect(result.stats.addedLines).toBe(0)
    expect(result.stats.removedLines).toBe(0)
  })

  it('reports syntax or empty errors on either side', () => {
    expect(compareJson('', '{}').valid).toBe(false)
    const badRight = compareJson('{"a": 1}', '{ invalid')
    expect(badRight.valid).toBe(false)
    expect(badRight.error).toContain('Modified JSON syntax error')
  })
})
