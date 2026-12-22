import { authHttp } from '@/core/services/auth/authApi'
import type { ApiEnvelope } from '@/core/services/http/apiClient'
import type {
  DbColumnItem,
  DbConnectionItem,
  DbQueryResult,
  DbTableItem,
  DbTestResult,
  SaveDbConnectionPayload,
} from '../types/database'

const BASE = '/database/database'

export const databaseApi = {
  async listConnections(): Promise<DbConnectionItem[]> {
    const res = await authHttp.get<ApiEnvelope<DbConnectionItem[]>>(`${BASE}/connections`)
    return res.data.data
  },

  async saveConnection(payload: SaveDbConnectionPayload): Promise<DbConnectionItem> {
    const res = await authHttp.post<ApiEnvelope<DbConnectionItem>>(`${BASE}/save`, payload)
    return res.data.data
  },

  async deleteConnection(id: number): Promise<void> {
    await authHttp.post(`${BASE}/delete`, { id })
  },

  async testConnection(payload: Partial<SaveDbConnectionPayload> & { connection_id?: number }): Promise<DbTestResult> {
    const res = await authHttp.post<ApiEnvelope<DbTestResult>>(`${BASE}/test`, payload)
    return res.data.data
  },

  async listTables(connectionId: number): Promise<DbTableItem[]> {
    const res = await authHttp.get<ApiEnvelope<DbTableItem[]>>(`${BASE}/tables`, {
      params: { connection_id: connectionId },
    })
    return res.data.data
  },

  async listColumns(connectionId: number, table: string): Promise<DbColumnItem[]> {
    const res = await authHttp.get<ApiEnvelope<DbColumnItem[]>>(`${BASE}/columns`, {
      params: { connection_id: connectionId, table },
    })
    return res.data.data
  },

  async runQuery(connectionId: number, sql: string, allowWrite = false): Promise<DbQueryResult> {
    const res = await authHttp.post<ApiEnvelope<DbQueryResult>>(`${BASE}/query`, {
      connection_id: connectionId,
      sql,
      allow_write: allowWrite,
    })
    return res.data.data
  },
}
