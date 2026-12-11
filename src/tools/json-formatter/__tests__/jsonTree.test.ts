import { describe, expect, it } from 'vitest'
import { buildJsonTree, filterJsonTree } from '../utils/jsonTree'

describe('jsonTree', () => {
  it('builds tree nodes with accurate JSONPath for objects, arrays, and special keys', () => {
    const raw = JSON.stringify({
      user: {
        name: 'Nguyễn Văn A',
        roles: ['admin', 'editor'],
      },
      'kebab-key': true,
    })

    const result = buildJsonTree(raw)
    expect(result.error).toBeUndefined()
    expect(result.tree).toHaveLength(1)

    const root = result.tree[0]
    expect(root.path).toBe('$')
    expect(root.children?.[0].path).toBe('$.user')
    expect(root.children?.[0].children?.[0].path).toBe('$.user.name')
    expect(root.children?.[0].children?.[0].preview).toBe('"Nguyễn Văn A"')
    expect(root.children?.[0].children?.[1].children?.[1].path).toBe('$.user.roles[1]')
    expect(root.children?.[1].path).toBe('$["kebab-key"]')
  })

  it('returns empty tree for whitespace and error for invalid JSON', () => {
    expect(buildJsonTree('   ')).toEqual({ tree: [] })
    const invalid = buildJsonTree('{ bad')
    expect(invalid.tree).toEqual([])
    expect(invalid.error).toBeDefined()
  })

  it('filters tree nodes and expands matching ancestor paths', () => {
    const { tree } = buildJsonTree(
      JSON.stringify({
        meta: { version: 1 },
        profile: { city: 'Hồ Chí Minh' },
      }),
    )

    const filtered = filterJsonTree(tree, 'hồ chí minh')
    expect(filtered.filtered).toHaveLength(1)
    expect(filtered.filtered[0].children).toHaveLength(1)
    expect(filtered.filtered[0].children?.[0].path).toBe('$.profile')
    expect(filtered.expandedKeys).toContain('$')
    expect(filtered.expandedKeys).toContain('$.profile')
  })
})
