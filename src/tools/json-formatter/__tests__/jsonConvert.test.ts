import { describe, expect, it } from 'vitest'
import { convertDataFormat } from '../utils/jsonConvert'

describe('jsonConvert', () => {
  it('converts JSON to YAML and back to JSON', () => {
    const json = '{"name":"DevForge","version":1}'
    const yamlRes = convertDataFormat(json, 'json', 'yaml')
    expect(yamlRes.success).toBe(true)
    expect(yamlRes.result).toContain('name: DevForge')

    const back = convertDataFormat(yamlRes.result, 'yaml', 'json')
    expect(back.success).toBe(true)
    expect(JSON.parse(back.result)).toEqual({ name: 'DevForge', version: 1 })
  })

  it('converts JSON to XML and back to JSON', () => {
    const json = '{"user":{"name":"An","age":25}}'
    const xmlRes = convertDataFormat(json, 'json', 'xml')
    expect(xmlRes.success).toBe(true)
    expect(xmlRes.result).toContain('<name>An</name>')

    const back = convertDataFormat(xmlRes.result, 'xml', 'json')
    expect(back.success).toBe(true)
    expect(JSON.parse(back.result)).toEqual({ user: { name: 'An', age: 25 } })
  })

  it('converts JSON array to CSV and back to JSON', () => {
    const json = '[{"id":1,"name":"Alice"},{"id":2,"name":"Bob"}]'
    const csvRes = convertDataFormat(json, 'json', 'csv')
    expect(csvRes.success).toBe(true)
    expect(csvRes.result).toContain('id,name')

    const back = convertDataFormat(csvRes.result, 'csv', 'json')
    expect(back.success).toBe(true)
    expect(JSON.parse(back.result)).toEqual([
      { id: 1, name: 'Alice' },
      { id: 2, name: 'Bob' },
    ])
  })
})
