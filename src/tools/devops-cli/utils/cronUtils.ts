export interface ParsedCron {
  valid: boolean
  error?: string
  description: string
  nextRuns: string[]
}

function matchField(expr: string, val: number, min: number, max: number): boolean {
  if (expr === '*') return true
  return expr.split(',').some((part) => {
    const [rangePart, stepStr] = part.split('/')
    const step = stepStr ? Math.max(1, Number(stepStr)) : 1
    if (Number.isNaN(step)) return false
    if (rangePart === '*') return (val - min) % step === 0
    if (rangePart.includes('-')) {
      const [s, e] = rangePart.split('-').map(Number)
      return !Number.isNaN(s) && !Number.isNaN(e) && val >= s && val <= e && (val - s) % step === 0
    }
    const exact = Number(rangePart)
    return !Number.isNaN(exact) && exact >= min && exact <= max && val === exact
  })
}

function describePart(part: string, unit: string): string {
  if (part === '*') return `every ${unit}`
  if (part.startsWith('*/')) return `every ${part.slice(2)} ${unit}(s)`
  return `at ${unit} ${part}`
}

export function parseCronExpression(raw: string, count = 5, fromDate = new Date()): ParsedCron {
  const parts = raw.trim().split(/\s+/)
  if (parts.length !== 5) {
    return { valid: false, error: 'Standard cron requires 5 space-separated fields (min hour dom mon dow).', description: '', nextRuns: [] }
  }
  const [minE, hourE, domE, monE, dowE] = parts
  const fieldPattern = /^(\*|\*\/\d+|\d+(-\d+)?(\/\d+)?)(,(\*|\*\/\d+|\d+(-\d+)?(\/\d+)?))*$/
  if (!parts.every((p) => fieldPattern.test(p))) {
    return { valid: false, error: 'Invalid cron field syntax.', description: '', nextRuns: [] }
  }

  const description = `Runs ${describePart(minE, 'minute')}, ${describePart(hourE, 'hour')}, ${describePart(domE, 'day')}, ${describePart(monE, 'month')}, ${describePart(dowE, 'weekday')}.`
  const nextRuns: string[] = []
  const cursor = new Date(fromDate.getTime())
  cursor.setSeconds(0, 0)
  cursor.setMinutes(cursor.getMinutes() + 1)

  let guard = 0
  while (nextRuns.length < count && guard < 60 * 24 * 60) {
    guard++
    if (
      matchField(minE, cursor.getMinutes(), 0, 59) &&
      matchField(hourE, cursor.getHours(), 0, 23) &&
      matchField(domE, cursor.getDate(), 1, 31) &&
      matchField(monE, cursor.getMonth() + 1, 1, 12) &&
      matchField(dowE, cursor.getDay(), 0, 6)
    ) {
      nextRuns.push(cursor.toISOString().replace('T', ' ').slice(0, 16) + ' UTC')
    }
    cursor.setMinutes(cursor.getMinutes() + 1)
  }

  return { valid: true, description, nextRuns }
}
