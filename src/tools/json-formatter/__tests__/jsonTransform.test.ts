import { describe, expect, it } from 'vitest'
import {
  escapeJsonString,
  repairJsonText,
  sortJsonKeys,
  unescapeJsonString,
} from '../utils/jsonTransform'

describe('jsonTransform', () => {
  it('repairs malformed JSON with trailing commas and single quotes', () => {
    const broken = "{name: 'DevForge', tags: ['json', 'yaml',],}"
    const res = repairJsonText(broken, 2)
    expect(res.success).toBe(true)
    expect(JSON.parse(res.result)).toEqual({ name: 'DevForge', tags: ['json', 'yaml'] })
  })

  it('sorts object keys recursively in ascending and descending order', () => {
    const raw = '{"z":1,"a":{"d":4,"b":2}}'
    const asc = sortJsonKeys(raw, 'asc', 'minified')
    expect(asc.success).toBe(true)
    expect(asc.result).toBe('{"a":{"b":2,"d":4},"z":1}')

    const desc = sortJsonKeys(raw, 'desc', 'minified')
    expect(desc.success).toBe(true)
    expect(desc.result).toBe('{"z":1,"a":{"d":4,"b":2}}')
  })

  it('escapes and unescapes multi-layer JSON strings', () => {
    const raw = '{"hello":"world"}'
    const escaped = escapeJsonString(raw)
    expect(escaped.success).toBe(true)
    expect(escaped.result).toBe('"{\\"hello\\":\\"world\\"}"')

    const doubleEscaped = escapeJsonString(escaped.result)
    const unescaped = unescapeJsonString(doubleEscaped.result)
    expect(unescaped.success).toBe(true)
    expect(unescaped.result).toBe(raw)
  })
})
