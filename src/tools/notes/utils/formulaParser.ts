/**
 * Safe Excel-like formula evaluator (zero eval / Function usage).
 * Supports SUM, AVERAGE/AVG, MIN, MAX, COUNT over cell ranges and basic + - * / arithmetic.
 */

export function colIndexToLabel(index: number): string {
  let n = index
  let label = ''
  while (n >= 0) {
    label = String.fromCharCode((n % 26) + 65) + label
    n = Math.floor(n / 26) - 1
  }
  return label
}

export function labelToColIndex(label: string): number {
  let result = 0
  const upper = label.toUpperCase()
  for (let i = 0; i < upper.length; i++) {
    result = result * 26 + (upper.charCodeAt(i) - 64)
  }
  return result - 1
}

export function parseCellRef(ref: string): { row: number; col: number } | null {
  const match = /^\$?([A-Za-z]+)\$?(\d+)$/.exec(ref.trim())
  if (!match) return null
  const col = labelToColIndex(match[1])
  const row = Number(match[2]) - 1
  if (col < 0 || row < 0) return null
  return { row, col }
}

function toNumber(val: string): number | null {
  const trimmed = val.trim()
  if (trimmed === '') return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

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
    const raw = rows[coord.row]?.[coord.col] ?? ''
    return [evaluateCellValue(raw, rows, visited, key)]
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
      const key = `${r}:${c}`
      const raw = rows[r]?.[c] ?? ''
      values.push(evaluateCellValue(raw, rows, visited, key))
    }
  }
  return values
}

function evaluateFunction(name: string, argsRaw: string, rows: string[][], visited: Set<string>): number | string {
  const args = argsRaw.split(',').map((s) => s.trim()).filter(Boolean)
  const nums: number[] = []
  for (const arg of args) {
    const expanded = expandRangeValues(arg, rows, visited)
    for (const v of expanded) {
      if (v === '#CYCLE!') return '#CYCLE!'
      const n = toNumber(v)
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
  // Replace function calls first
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

  // Replace cell references with numeric values
  resolved = resolved.replace(/\$?[A-Za-z]+\$?\d+/g, (ref) => {
    const coord = parseCellRef(ref)
    if (!coord) return '0'
    const key = `${coord.row}:${coord.col}`
    const val = evaluateCellValue(rows[coord.row]?.[coord.col] ?? '', rows, visited, key)
    if (val === '#CYCLE!') {
      cycleDetected = true
      return '0'
    }
    const num = toNumber(val)
    return num === null ? '0' : String(num)
  })
  if (cycleDetected) {
    return '#CYCLE!'
  }

  // Strict tokenizer allowing only numbers, decimals, whitespace, parentheses, and + - * /
  if (!/^[0-9+\-*/().\s]+$/.test(resolved)) {
    return '#ERR!'
  }

  const tokens = resolved.match(/\d+(?:\.\d+)?|[+\-*/()]/g) ?? []
  let pos = 0

  const parsePrimary = (): number => {
    const tok = tokens[pos]
    if (tok === '(') {
      pos++
      const val = parseExpr()
      if (tokens[pos] === ')') pos++
      return val
    }
    if (tok === '-') {
      pos++
      return -parsePrimary()
    }
    if (tok === '+') {
      pos++
      return parsePrimary()
    }
    const num = Number(tok)
    pos++
    return Number.isFinite(num) ? num : NaN
  }

  const parseTerm = (): number => {
    let left = parsePrimary()
    while (tokens[pos] === '*' || tokens[pos] === '/') {
      const op = tokens[pos++]
      const right = parsePrimary()
      left = op === '*' ? left * right : right === 0 ? NaN : left / right
    }
    return left
  }

  const parseExpr = (): number => {
    let left = parseTerm()
    while (tokens[pos] === '+' || tokens[pos] === '-') {
      const op = tokens[pos++]
      const right = parseTerm()
      left = op === '+' ? left + right : left - right
    }
    return left
  }

  const result = parseExpr()
  if (!Number.isFinite(result) || pos !== tokens.length) return '#ERR!'
  return Math.round(result * 1e6) / 1e6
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

  const expr = raw.slice(1).trim()
  const out = evaluateArithmetic(expr, rows, visited)

  if (cellKey) visited.delete(cellKey)
  return String(out)
}
