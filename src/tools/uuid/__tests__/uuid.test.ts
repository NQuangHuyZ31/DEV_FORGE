import { describe, expect, it } from 'vitest'
import {
  generateId,
  generateIdBatch,
  generateNamespaceUuid,
  generateUuidV4,
  generateUuids,
  inspectId,
} from '../utils/uuid'
import { UUID_NAMESPACES } from '../configs/uuidConstants'

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

describe('UUID Utilities', () => {
  it('generates a valid RFC 4122 v4 UUID', () => {
    const id = generateUuidV4()
    expect(UUID_V4_REGEX.test(id)).toBe(true)
  })

  it('generates the exact requested number of UUIDs (T-05)', () => {
    const list = generateUuids(7)
    expect(list.length).toBe(7)
    for (const id of list) {
      expect(UUID_V4_REGEX.test(id)).toBe(true)
    }
  })

  it('supports uppercase formatting', () => {
    const id = generateUuidV4({ uppercase: true })
    expect(id).toBe(id.toUpperCase())
    expect(UUID_V4_REGEX.test(id)).toBe(true)
  })

  it('supports removing hyphens', () => {
    const id = generateUuidV4({ hyphens: false })
    expect(id).not.toContain('-')
    expect(id.length).toBe(32)
  })

  it('clamps bounds between 1 and 100', () => {
    expect(generateUuids(0).length).toBe(1)
    expect(generateUuids(200).length).toBe(100)
  })

  it('generates v1, v7, NIL, MAX, ULID, and NanoID', () => {
    expect(inspectId(generateId('v7')).versionLabel).toBe('UUID v7')
    expect(inspectId(generateId('v1')).versionLabel).toBe('UUID v1')
    expect(inspectId(generateId('nil')).versionLabel).toBe('NIL (All Zeros)')
    expect(inspectId(generateId('max')).versionLabel).toBe('MAX (All Ones)')

    const ulidVal = generateId('ulid')
    expect(ulidVal).toHaveLength(26)
    expect(inspectId(ulidVal).kind).toBe('ULID')

    const nanoBatch = generateIdBatch(3, 'nanoid', { nanoLength: 12 })
    expect(nanoBatch).toHaveLength(3)
    expect(nanoBatch[0]).toHaveLength(12)
  })

  it('extracts embedded timestamps from UUID v7, UUID v1, and ULID', () => {
    const v7 = inspectId(generateId('v7'))
    expect(v7.valid).toBe(true)
    expect(v7.timestampIso).toBeDefined()

    const v1 = inspectId(generateId('v1'))
    expect(v1.valid).toBe(true)
    expect(v1.timestampIso).toBeDefined()

    const ulidRes = inspectId(generateId('ulid'))
    expect(ulidRes.valid).toBe(true)
    expect(ulidRes.timestampIso).toBeDefined()

    expect(inspectId('not-a-valid-id').valid).toBe(false)
  })

  it('generates deterministic v3 and v5 namespace UUIDs', () => {
    const v5a = generateNamespaceUuid('v5', UUID_NAMESPACES.DNS, 'devforge.io')
    const v5b = generateNamespaceUuid('v5', UUID_NAMESPACES.DNS, 'devforge.io')
    expect(v5a.success).toBe(true)
    expect(v5a.result).toBe(v5b.result)
    expect(inspectId(v5a.result).versionLabel).toBe('UUID v5')

    const v3 = generateNamespaceUuid('v3', UUID_NAMESPACES.URL, 'https://devforge.io')
    expect(v3.success).toBe(true)
    expect(inspectId(v3.result).versionLabel).toBe('UUID v3')

    expect(generateNamespaceUuid('v5', 'invalid-ns', 'test').success).toBe(false)
  })
})
