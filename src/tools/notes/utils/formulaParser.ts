/**
 * Safe Excel-like formula evaluator (zero eval / Function usage).
 * Supports SUM, AVERAGE/AVG, MIN, MAX, COUNT over cell ranges and basic + - * / arithmetic.
 */
import { colIndexToLabel, evaluateTokens, labelToColIndex, parseCellRef, toFiniteNumber } from './formulaRefs'

export { colIndexToLabel, labelToColIndex, parseCellRef }

function expandRangeValues(
  rangeText: string,
  rows: string[][],
  visited: Set<string>,
): string[] {
  const parts = rangeText.split(':')
  if (parts.length === 1) {
    const coord = parseCellRef(parts[0])
    if (!coord) return [parts[0].trim()]
    const key = `${coord.row}:${coord.col}`
    return [evaluateCellValue(rows[coord.row]?.[coord.col] ?? '', rows, visited, key)]
  }
  if (parts.length !== 2) return []
  const start = parseCellRef(parts[0])
  const end = parseCellRef(parts[1])
  if (!start || !end) return []

  const rMin = Math.min(start.row, end.row)
  const rMax = Math.max(start.row, end.row)
  const cMin = Math.min(start.col, end.col)
  const cMax = Math.max(start.col, end.col)
  const values: string[] = []
  for (let r = rMin; r <= rMax; r++) {
    for (let c = cMin; c <= cMax; c++) {
      values.push(evaluateCellValue(rows[r]?.[c] ?? '', rows, visited, `${r}:${c}`))
    }
  }
  return values
}

function evaluateFunction(name: string, argsRaw: string, rows: string[][], visited: Set<string>): number | string {
  const args = argsRaw.split(',').map((s) => s.trim()).filter(Boolean)
  const nums: number[] = []
  for (const arg of args) {
    for (const v of expandRangeValues(arg, rows, visited)) {
      if (v === '#CYCLE!') return '#CYCLE!'
      const n = toFiniteNumber(v)
      if (n !== null) nums.push(n)
    }
  }

  switch (name) {
    case 'SUM':
      return nums.reduce((acc, n) => acc + n, 0)
    case 'AVERAGE':
    case 'AVG':
      return nums.length === 0 ? 0 : nums.reduce((acc, n) => acc + n, 0) / nums.length
    case 'MIN':
      return nums.length === 0 ? 0 : Math.min(...nums)
    case 'MAX':
      return nums.length === 0 ? 0 : Math.max(...nums)
    case 'COUNT':
      return nums.length
    default:
      return '#NAME?'
  }
}

function evaluateArithmetic(expr: string, rows: string[][], visited: Set<string>): number | string {
  const fnPattern = /(SUM|AVERAGE|AVG|MIN|MAX|COUNT)\(([^()]*)\)/gi
  let resolved = expr
  let cycleDetected = false
  let safety = 0
  while (fnPattern.test(resolved) && safety < 10) {
    safety++
    resolved = resolved.replace(fnPattern, (_, fn: string, args: string) => {
      const res = evaluateFunction(fn.toUpperCase(), args, rows, visited)
      if (res === '#CYCLE!') {
        cycleDetected = true
        return '0'
      }
      return typeof res === 'number' ? String(res) : 'NaN'
    })
  }
  if (cycleDetected) return '#CYCLE!'

  resolved = resolved.replace(/\$?[A-Za-z]+\$?\d+/g, (ref) => {
    const coord = parseCellRef(ref)
    if (!coord) return '0'
    const val = evaluateCellValue(rows[coord.row]?.[coord.col] ?? '', rows, visited, `${coord.row}:${coord.col}`)
    if (val === '#CYCLE!') {
      cycleDetected = true
      return '0'
    }
    const num = toFiniteNumber(val)
    return num === null ? '0' : String(num)
  })
  if (cycleDetected) return '#CYCLE!'
  if (!/^[0-9+\-*/().\s]+$/.test(resolved)) return '#ERR!'

  const tokens = resolved.match(/\d+(?:\.\d+)?|[+\-*/()]/g) ?? []
  const result = evaluateTokens(tokens)
  return Number.isFinite(result) ? result : '#ERR!'
}

export function evaluateCellValue(
  raw: string,
  rows: string[][],
  visited: Set<string> = new Set(),
  cellKey?: string,
): string {
  if (!raw || !raw.startsWith('=')) return raw
  if (cellKey) {
    if (visited.has(cellKey)) return '#CYCLE!'
    visited.add(cellKey)
  }

  const out = evaluateArithmetic(raw.slice(1).trim(), rows, visited)
  if (cellKey) visited.delete(cellKey)
  return String(out)
}
