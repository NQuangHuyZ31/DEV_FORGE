export type DbDriver = 'mysql' | 'pgsql'
export type DbSslMode = 'disable' | 'prefer' | 'require'

export interface DbConnectionItem {
  id: number
  name: string
  driver: DbDriver
  host: string
  port: number
  database_name: string
  username: string
  ssl_mode: DbSslMode
  has_password: boolean
}

export interface SaveDbConnectionPayload {
  id?: number
  name: string
  driver: DbDriver
  host: string
  port: number
  database_name: string
  username: string
  password?: string
  ssl_mode: DbSslMode
}

export interface DbTestResult {
  ok: boolean
  latency_ms: number
  server_version: string
}

export interface DbTableItem {
  name: string
  type: string
}

export interface DbColumnItem {
  name: string
  data_type: string
  nullable: boolean
  default: string | null
}

export interface DbQueryResult {
  columns: string[]
  rows: Array<Record<string, unknown>>
  row_count: number
  duration_ms: number
  truncated: boolean
}
