import { describe, expect, it } from 'vitest'
import { generateCodeFromJson } from '../utils/jsonCodegen'

describe('jsonCodegen', () => {
  const sample = JSON.stringify({
    id: 1,
    email: 'dev@devforge.io',
    active: true,
    profile: { role: 'admin' },
  })

  it('generates TypeScript interfaces', () => {
    const res = generateCodeFromJson(sample, 'typescript', 'UserPayload')
    expect(res.success).toBe(true)
    expect(res.code).toContain('export interface UserPayload')
    expect(res.code).toContain('export interface Profile')
    expect(res.code).toContain('email: string')
  })

  it('generates Zod schemas', () => {
    const res = generateCodeFromJson(sample, 'zod', 'UserPayload')
    expect(res.success).toBe(true)
    expect(res.code).toContain('export const UserPayloadSchema = z.object')
    expect(res.code).toContain('id: z.number().int()')
  })

  it('generates PHP 8.3+ readonly DTO classes', () => {
    const res = generateCodeFromJson(sample, 'php', 'UserPayload')
    expect(res.success).toBe(true)
    expect(res.code).toContain('declare(strict_types=1);')
    expect(res.code).toContain('final readonly class UserPayload')
    expect(res.code).toContain('public Profile $profile')
  })
})
