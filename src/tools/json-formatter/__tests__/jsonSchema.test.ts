import { describe, expect, it } from 'vitest'
import { validateWithSchema } from '../utils/jsonSchema'

describe('jsonSchema', () => {
  const schema = JSON.stringify({
    type: 'object',
    required: ['name', 'age'],
    properties: {
      name: { type: 'string' },
      age: { type: 'integer', minimum: 0 },
    },
  })

  it('passes when payload matches schema', () => {
    const res = validateWithSchema('{"name":"DevForge","age":3}', schema)
    expect(res.valid).toBe(true)
    expect(res.issues).toEqual([])
  })

  it('returns detailed issues when payload violates schema', () => {
    const res = validateWithSchema('{"name":"DevForge","age":-1}', schema)
    expect(res.valid).toBe(false)
    expect(res.issues.length).toBeGreaterThan(0)
    expect(res.issues[0].path).toBe('/age')
  })

  it('reports syntax errors cleanly', () => {
    const bad = validateWithSchema('{ broken', schema)
    expect(bad.valid).toBe(false)
    expect(bad.error).toContain('JSON payload syntax error')
  })
})
