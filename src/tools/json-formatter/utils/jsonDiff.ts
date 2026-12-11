import { diffJson, type Change } from 'diff'

export interface JsonDiffStats {
  addedLines: number
  removedLines: number
  unchangedLines: number
}

export interface JsonDiffResult {
  valid: boolean
  error?: string
  changes: Change[]
  stats: JsonDiffStats
}

const EMPTY_STATS: JsonDiffStats = {
  addedLines: 0,
  removedLines: 0,
  unchangedLines: 0,
}

function parseSide(raw: string, sideLabel: string): { ok: true; value: unknown } | { ok: false; error: string } {
  if (!raw || raw.trim() === '') {
    return { ok: false, error: `${sideLabel} JSON is empty.` }
  }

  try {
    return { ok: true, value: JSON.parse(raw) }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    return { ok: false, error: `${sideLabel} JSON syntax error: ${msg}` }
  }
}

function countLines(value: string): number {
  const lines = value.split('\n')
  return lines[lines.length - 1] === '' ? lines.length - 1 : lines.length
}

export function compareJson(leftRaw: string, rightRaw: string): JsonDiffResult {
  const left = parseSide(leftRaw, 'Original')
  if (!left.ok) {
    return { valid: false, error: left.error, changes: [], stats: EMPTY_STATS }
  }

  const right = parseSide(rightRaw, 'Modified')
  if (!right.ok) {
    return { valid: false, error: right.error, changes: [], stats: EMPTY_STATS }
  }

  const changes = diffJson(left.value as object, right.value as object)
  let addedLines = 0
  let removedLines = 0
  let unchangedLines = 0

  for (const part of changes) {
    const lines = countLines(part.value)
    if (part.added) {
      addedLines += lines
    } else if (part.removed) {
      removedLines += lines
    } else {
      unchangedLines += lines
    }
  }

  return {
    valid: true,
    changes,
    stats: { addedLines, removedLines, unchangedLines },
  }
}
