import { describe, expect, it } from 'vitest'
import { runJsonPathQuery } from '../utils/jsonQuery'

describe('jsonQuery', () => {
  const payload = JSON.stringify({
    users: [
      { id: 1, email: 'a@test.com' },
      { id: 2, email: 'b@test.com' },
    ],
  })

  it('extracts matching values using JSONPath', () => {
    const res = runJsonPathQuery(payload, '$.users[*].email')
    expect(res.success).toBe(true)
    expect(res.count).toBe(2)
    expect(JSON.parse(res.formatted)).toEqual(['a@test.com', 'b@test.com'])
  })

  it('returns error for empty input or empty expression', () => {
    expect(runJsonPathQuery('', '$.*').success).toBe(false)
    expect(runJsonPathQuery(payload, '').success).toBe(false)
  })
})
