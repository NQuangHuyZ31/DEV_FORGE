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

export function toFiniteNumber(val: string): number | null {
  const trimmed = val.trim()
  if (trimmed === '') return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

export function evaluateTokens(tokens: string[]): number {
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
  if (!Number.isFinite(result) || pos !== tokens.length) return NaN
  return Math.round(result * 1e6) / 1e6
}
