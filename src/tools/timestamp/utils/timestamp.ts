import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import utc from 'dayjs/plugin/utc'

dayjs.extend(relativeTime)
dayjs.extend(utc)

export * from './worldTimezones'
export * from './dateCalculator'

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
  let timezone = 'Local Time'
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local'
  } catch {
    // fallback
  }
  return { timezone, offsetMinutes: now.utcOffset(), offsetString: `UTC${now.format('Z')}` }
}

export function getRelativeTimeString(date: Date): string {
  return dayjs(date).fromNow()
}

export function convertTimestampToDate(
  input: string | number,
  unit: TimestampUnit = 'auto',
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

  const detectedUnit: 's' | 'ms' =
    unit === 'auto' ? (Math.abs(rawNum) > 99999999999 ? 'ms' : 's') : unit
  const finalMs = detectedUnit === 's' ? rawNum * 1000 : rawNum

  if (finalMs < -62135596800000 || finalMs > 32503680000000) {
    return { isValid: false, error: 'Timestamp is out of supported range (years 0001 - 3000)' }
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

export function convertDateToTimestamp(date: Date): { seconds: number; milliseconds: number } {
  const ms = dayjs(date).valueOf()
  return { seconds: Math.floor(ms / 1000), milliseconds: ms }
}
