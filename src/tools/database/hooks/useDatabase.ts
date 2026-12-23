import { useCallback, useEffect, useState } from 'react'
import { message } from 'antd'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/core/hooks/useAuth'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { databaseApi } from '../services/databaseApi'
import type { DbColumnItem, DbConnectionItem, DbQueryResult, DbTableItem } from '../types/database'
import { loadQueryHistory, saveQueryHistory, type QueryHistoryEntry } from '../utils/sqlHelpers'

export function useDatabase() {
  const { user } = useAuth()
  const { t } = useTranslation()
  const [connections, setConnections] = useState<DbConnectionItem[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [tables, setTables] = useState<DbTableItem[]>([])
  const [selectedTable, setSelectedTable] = useState<string | null>(null)
  const [columns, setColumns] = useState<DbColumnItem[]>([])
  const [sql, setSql] = useState('SELECT 1 AS ok;')
  const [allowWrite, setAllowWrite] = useState(false)
  const [result, setResult] = useState<DbQueryResult | null>(null)
  const [queryError, setQueryError] = useState<string | null>(null)
  const [loadingConns, setLoadingConns] = useState(false)
  const [loadingSchema, setLoadingSchema] = useState(false)
  const [running, setRunning] = useState(false)
  const [history, setHistory] = useState<QueryHistoryEntry[]>(() => loadQueryHistory())

  const refreshConnections = useCallback(async () => {
    if (!user) return
    setLoadingConns(true)
    try {
      const list = await databaseApi.listConnections()
      setConnections(list)
      setSelectedId((prev) => (prev && list.some((c) => c.id === prev) ? prev : (list[0]?.id ?? null)))
    } catch {
      setConnections([])
    } finally {
      setLoadingConns(false)
    }
  }, [user])

  useEffect(() => {
    if (!user) return
    let cancelled = false
    void (async () => {
      try {
        const list = await databaseApi.listConnections()
        if (cancelled) return
        setConnections(list)
        setSelectedId((prev) => (prev && list.some((c) => c.id === prev) ? prev : (list[0]?.id ?? null)))
      } catch {
        if (!cancelled) setConnections([])
      }
    })()
    return () => { cancelled = true }
  }, [user])

  const loadTables = useCallback(async (connId: number) => {
    setLoadingSchema(true)
    setSelectedTable(null)
    setColumns([])
    try {
      setTables(await databaseApi.listTables(connId))
    } catch (err) {
      setTables([])
      message.error(extractApiErrorMessage(err, t('dbStudio.schemaError')))
    } finally {
      setLoadingSchema(false)
    }
  }, [t])

  useEffect(() => {
    if (!user || !selectedId) return
    let cancelled = false
    void (async () => {
      try {
        const list = await databaseApi.listTables(selectedId)
        if (!cancelled) {
          setSelectedTable(null)
          setColumns([])
          setTables(list)
        }
      } catch (err) {
        if (!cancelled) {
          setTables([])
          message.error(extractApiErrorMessage(err, t('dbStudio.schemaError')))
        }
      }
    })()
    return () => { cancelled = true }
  }, [user, selectedId, t])

  const selectTable = useCallback(async (tableName: string) => {
    setSelectedTable(tableName)
    if (!selectedId) return
    try {
      setColumns(await databaseApi.listColumns(selectedId, tableName))
    } catch {
      setColumns([])
    }
  }, [selectedId])

  const runQuery = useCallback(async (overrideSql?: string) => {
    if (!selectedId) {
      message.warning(t('dbStudio.selectConnFirst'))
      return
    }
    const queryText = (overrideSql ?? sql).trim()
    if (!queryText) return
    const activeConn = connections.find((c) => c.id === selectedId)
    const driver = activeConn?.driver ?? 'mysql'
    setRunning(true)
    setQueryError(null)
    try {
      const res = await databaseApi.runQuery(selectedId, queryText, allowWrite)
      setResult(res)
      const entry: QueryHistoryEntry = { id: `${Date.now()}`, sql: queryText, driver, ok: true, durationMs: res.duration_ms, at: Date.now() }
      setHistory((prev) => { const next = [entry, ...prev.filter((h) => h.sql !== queryText)].slice(0, 30); saveQueryHistory(next); return next })
    } catch (err) {
      setResult(null)
      setQueryError(extractApiErrorMessage(err, t('dbStudio.queryError')))
      const entry: QueryHistoryEntry = { id: `${Date.now()}`, sql: queryText, driver, ok: false, at: Date.now() }
      setHistory((prev) => { const next = [entry, ...prev.filter((h) => h.sql !== queryText)].slice(0, 30); saveQueryHistory(next); return next })
    } finally {
      setRunning(false)
    }
  }, [selectedId, sql, allowWrite, connections, t])

  const clearHistory = useCallback(() => { setHistory([]); saveQueryHistory([]) }, [])
  const activeDriver = connections.find((c) => c.id === selectedId)?.driver ?? 'mysql'

  return {
    user, connections, selectedId, setSelectedId, activeDriver,
    tables, selectedTable, selectTable, columns,
    sql, setSql, allowWrite, setAllowWrite,
    result, queryError, loadingConns, loadingSchema, running,
    history, clearHistory,
    refreshConnections, loadTables, runQuery,
  }
}
