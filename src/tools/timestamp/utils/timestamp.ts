import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import utc from 'dayjs/plugin/utc'

dayjs.extend(relativeTime)
dayjs.extend(utc)

export type TimestampUnit = 's' | 'ms' | 'auto'

export interface TimestampConvertResult {
  isValid: boolean
  date?: Date
  seconds?: number
  milliseconds?: number
  utcIso?: string
  utcString?: string
  localString?: string
  unitDetected?: 's' | 'ms'
  relative?: string
  error?: string
}

export function getCurrentTimezoneInfo(): {
  timezone: string
  offsetMinutes: number
  offsetString: string
} {
  const now = dayjs()
  const offsetMinutes = now.utcOffset()
  const offsetString = `UTC${now.format('Z')}`

  let timezone = 'Local Time'
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local'
  } catch {
    // fallback
  }

  return {
    timezone,
    offsetMinutes,
    offsetString,
  }
}

export function getRelativeTimeString(date: Date): string {
  return dayjs(date).fromNow()
}

/**
 * Convert timestamp string or number to structured date outputs
 */
export function convertTimestampToDate(
  input: string | number,
  unit: TimestampUnit = 'auto'
): TimestampConvertResult {
  if (input === '' || input === null || input === undefined) {
    return { isValid: false, error: 'Timestamp is required' }
  }

  const clean = typeof input === 'string' ? input.trim() : String(input)
  if (!/^-?\d+(\.\d+)?$/.test(clean)) {
    return { isValid: false, error: 'Invalid numeric timestamp format' }
  }

  const rawNum = parseFloat(clean)
  if (Number.isNaN(rawNum)) {
    return { isValid: false, error: 'Failed to parse timestamp number' }
  }

  let finalMs: number
  let detectedUnit: 's' | 'ms'

  if (unit === 'auto') {
    if (Math.abs(rawNum) > 99999999999) {
      detectedUnit = 'ms'
      finalMs = rawNum
    } else {
      detectedUnit = 's'
      finalMs = rawNum * 1000
    }
  } else if (unit === 's') {
    detectedUnit = 's'
    finalMs = rawNum * 1000
  } else {
    detectedUnit = 'ms'
    finalMs = rawNum
  }

  if (finalMs < -62135596800000 || finalMs > 32503680000000) {
    return {
      isValid: false,
      error: 'Timestamp is out of supported range (years 0001 - 3000)',
    }
  }

  const parsed = dayjs(finalMs)
  if (!parsed.isValid()) {
    return { isValid: false, error: 'Invalid date resulting from timestamp' }
  }

  const date = parsed.toDate()
  return {
    isValid: true,
    date,
    seconds: Math.floor(finalMs / 1000),
    milliseconds: Math.floor(finalMs),
    utcIso: parsed.utc().toISOString(),
    utcString: date.toUTCString(),
    localString: date.toLocaleString(),
    unitDetected: detectedUnit,
    relative: parsed.fromNow(),
  }
}

/**
 * Convert Date instance to timestamps
 */
export function convertDateToTimestamp(date: Date): { seconds: number; milliseconds: number } {
  const ms = dayjs(date).valueOf()
  return {
    seconds: Math.floor(ms / 1000),
    milliseconds: ms,
  }
}

import duration from 'dayjs/plugin/duration'

dayjs.extend(duration)

export interface WorldTimezoneRow {
  zone: string
  label: string
  formatted: string
  offset: string
}

export const WORLD_TIMEZONES: Array<{ zone: string; label: string }> = [
  { zone: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { zone: 'Asia/Ho_Chi_Minh', label: 'Ho Chi Minh City (Vietnam)' },
  { zone: 'Asia/Singapore', label: 'Singapore' },
  { zone: 'Asia/Tokyo', label: 'Tokyo (Japan)' },
  { zone: 'Europe/London', label: 'London (UK)' },
  { zone: 'Europe/Berlin', label: 'Berlin (Germany)' },
  { zone: 'America/New_York', label: 'New York (US Eastern)' },
  { zone: 'America/Los_Angeles', label: 'Los Angeles (US Pacific)' },
  { zone: 'Australia/Sydney', label: 'Sydney (Australia)' },
]

function getZoneOffset(date: Date, timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
    }).formatToParts(date)
    return parts.find((p) => p.type === 'timeZoneName')?.value ?? ''
  } catch {
    return ''
  }
}

export function formatWorldTimezones(date: Date): WorldTimezoneRow[] {
  return WORLD_TIMEZONES.map(({ zone, label }) => {
    let formatted = date.toISOString()
    try {
      formatted = new Intl.DateTimeFormat('en-GB', {
        timeZone: zone,
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(date)
    } catch {
      // Keep ISO fallback if environment lacks tzdata
    }

    return {
      zone,
      label,
      formatted,
      offset: getZoneOffset(date, zone),
    }
  })
}

export function parseFlexibleDateInput(raw: string): dayjs.Dayjs | null {
  const trimmed = raw.trim()
  if (!trimmed) return null

  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    const conv = convertTimestampToDate(trimmed, 'auto')
    return conv.isValid && conv.date ? dayjs(conv.date) : null
  }

  const parsed = dayjs(trimmed)
  return parsed.isValid() ? parsed : null
}

export interface DateDiffResult {
  isValid: boolean
  direction?: 'after' | 'before' | 'same'
  breakdown?: {
    years: number
    months: number
    days: number
    hours: number
    minutes: number
    seconds: number
  }
  totals?: {
    days: number
    hours: number
    minutes: number
    seconds: number
  }
  error?: string
}

export function calculateDateDiff(startRaw: string, endRaw: string): DateDiffResult {
  const start = parseFlexibleDateInput(startRaw)
  if (!start) return { isValid: false, error: 'Invalid Start date or timestamp.' }

  const end = parseFlexibleDateInput(endRaw)
  if (!end) return { isValid: false, error: 'Invalid End date or timestamp.' }

  const diffMs = end.valueOf() - start.valueOf()
  const absMs = Math.abs(diffMs)
  const dur = dayjs.duration(absMs)

  return {
    isValid: true,
    direction: diffMs > 0 ? 'after' : diffMs < 0 ? 'before' : 'same',
    breakdown: {
      years: dur.years(),
      months: dur.months(),
      days: dur.days(),
      hours: dur.hours(),
      minutes: dur.minutes(),
      seconds: dur.seconds(),
    },
    totals: {
      days: Number((absMs / 86_400_000).toFixed(2)),
      hours: Number((absMs / 3_600_000).toFixed(2)),
      minutes: Math.floor(absMs / 60_000),
      seconds: Math.floor(absMs / 1_000),
    },
  }
}

export type DateMathUnit = 'minutes' | 'hours' | 'days' | 'weeks' | 'months' | 'years'

export interface DateMathResult {
  isValid: boolean
  utcIso?: string
  localString?: string
  seconds?: number
  milliseconds?: number
  relative?: string
  error?: string
}

export function addSubtractDate(
  baseRaw: string,
  operation: 'add' | 'subtract',
  amount: number,
  unit: DateMathUnit,
): DateMathResult {
  const base = parseFlexibleDateInput(baseRaw)
  if (!base) return { isValid: false, error: 'Invalid base date or timestamp.' }

  const safeAmount = Math.max(0, Math.floor(amount))
  const next = operation === 'add' ? base.add(safeAmount, unit) : base.subtract(safeAmount, unit)
  const ms = next.valueOf()

  return {
    isValid: true,
    utcIso: next.utc().toISOString(),
    localString: next.toDate().toLocaleString(),
    seconds: Math.floor(ms / 1000),
    milliseconds: ms,
    relative: next.fromNow(),
  }
}
