import dayjs from 'dayjs'
import duration from 'dayjs/plugin/duration'
import { convertTimestampToDate } from './timestamp'

dayjs.extend(duration)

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
