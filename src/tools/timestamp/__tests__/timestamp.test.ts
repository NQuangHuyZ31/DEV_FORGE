import { describe, it, expect } from 'vitest'
import { convertTimestampToDate, convertDateToTimestamp } from '../utils/timestamp'

describe('Timestamp Utilities', () => {
  it('correctly converts seconds timestamp (T-06)', () => {
    // 1700000000 = 2023-11-14T22:13:20.000Z
    const result = convertTimestampToDate('1700000000', 's')
    expect(result.isValid).toBe(true)
    expect(result.unitDetected).toBe('s')
    expect(result.utcIso).toBe('2023-11-14T22:13:20.000Z')
    expect(result.seconds).toBe(1700000000)
    expect(result.milliseconds).toBe(1700000000000)
  })

  it('correctly converts milliseconds timestamp (T-06)', () => {
    const result = convertTimestampToDate('1700000000123', 'ms')
    expect(result.isValid).toBe(true)
    expect(result.unitDetected).toBe('ms')
    expect(result.utcIso).toBe('2023-11-14T22:13:20.123Z')
    expect(result.milliseconds).toBe(1700000000123)
  })

  it('auto-detects between seconds and milliseconds accurately', () => {
    const secRes = convertTimestampToDate('1700000000', 'auto')
    expect(secRes.unitDetected).toBe('s')

    const msRes = convertTimestampToDate('1700000000000', 'auto')
    expect(msRes.unitDetected).toBe('ms')
  })

  it('handles invalid timestamp format cleanly', () => {
    const invalid = convertTimestampToDate('abc_not_a_time')
    expect(invalid.isValid).toBe(false)
    expect(invalid.error).toBeDefined()
  })

  it('converts Date instance back to seconds and milliseconds', () => {
    const d = new Date('2025-01-01T00:00:00.000Z')
    const res = convertDateToTimestamp(d)
    expect(res.seconds).toBe(1735689600)
    expect(res.milliseconds).toBe(1735689600000)
  })
})

import { addSubtractDate, calculateDateDiff, formatWorldTimezones } from '../utils/timestamp'

describe('World Timezones & Date Calculator', () => {
  it('formats a Date across all configured world timezones', () => {
    const rows = formatWorldTimezones(new Date('2026-01-01T00:00:00.000Z'))
    expect(rows.length).toBeGreaterThanOrEqual(9)
    expect(rows.some((r) => r.zone === 'Asia/Ho_Chi_Minh')).toBe(true)
    expect(rows.some((r) => r.zone === 'UTC')).toBe(true)
  })

  it('calculates exact date difference between two epochs or ISO strings', () => {
    const diff = calculateDateDiff('2026-01-01T00:00:00.000Z', '2026-01-03T12:30:00.000Z')
    expect(diff.isValid).toBe(true)
    expect(diff.direction).toBe('after')
    expect(diff.breakdown?.days).toBe(2)
    expect(diff.breakdown?.hours).toBe(12)
    expect(diff.breakdown?.minutes).toBe(30)
    expect(diff.totals?.hours).toBe(60.5)
  })

  it('adds and subtracts durations from a base timestamp', () => {
    const added = addSubtractDate('1700000000', 'add', 2, 'days')
    expect(added.isValid).toBe(true)
    expect(added.seconds).toBe(1700000000 + 2 * 86400)

    const subtracted = addSubtractDate('1700000000', 'subtract', 1, 'hours')
    expect(subtracted.isValid).toBe(true)
    expect(subtracted.seconds).toBe(1700000000 - 3600)

    expect(addSubtractDate('invalid-date', 'add', 1, 'days').isValid).toBe(false)
  })
})
