import { format } from 'sql-formatter'
import type { DbDriver } from '../types/database'

export interface QueryHistoryEntry {
  id: string
  sql: string
  driver: DbDriver
  ok: boolean
  durationMs?: number
  at: number
}

const HISTORY_KEY = 'devforge_db_history_v1'
const MAX_HISTORY = 30

export function formatSqlText(rawSql: string, driver: DbDriver = 'mysql'): string {
  return format(rawSql, { language: driver === 'pgsql' ? 'postgresql' : 'mysql', keywordCase: 'upper' })
}

export function toCsvSafe(columns: string[], rows: Array<Record<string, unknown>>): string {
  const esc = (v: unknown) => {
    let s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return [columns.map(esc).join(','), ...rows.map((r) => columns.map((c) => esc(r[c])).join(','))].join('\n')
}

export function toSqlInserts(tableName: string, columns: string[], rows: Array<Record<string, unknown>>): string {
  const safeTable = /^[a-zA-Z0-9_]+$/.test(tableName) ? tableName : 'exported_table'
  const colList = columns.join(', ')
  const lit = (v: unknown) => {
    if (v === null || v === undefined) return 'NULL'
    if (typeof v === 'number' || typeof v === 'boolean') return String(v)
    const str = typeof v === 'object' ? JSON.stringify(v) : String(v)
    return `'${str.replace(/'/g, "''")}'`
  }
  return rows.map((r) => `INSERT INTO ${safeTable} (${colList}) VALUES (${columns.map((c) => lit(r[c])).join(', ')});`).join('\n')
}

export function loadQueryHistory(): QueryHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY) : []
  } catch {
    return []
  }
}

export function saveQueryHistory(entries: QueryHistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY)))
  } catch {
    // ignore storage quota errors
  }
}
