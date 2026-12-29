import { useCallback, useEffect, useState } from 'react'
import type { FeedbackTicket } from '@/core/types/feedback'
import { adminApi } from '../services/adminApi'
import type { AdminAuditLog, AdminOverview, AdminUserItem } from '../types/admin'

export function useAdminConsole(isAdmin: boolean) {
  const [loading, setLoading] = useState(false)
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [tickets, setTickets] = useState<FeedbackTicket[]>([])
  const [logs, setLogs] = useState<AdminAuditLog[]>([])
  const [users, setUsers] = useState<AdminUserItem[]>([])
  const [statusFilter, setStatusFilter] = useState('')
  const [userSearch, setUserSearch] = useState('')

  const loadAll = useCallback(async () => {
    if (!isAdmin) return
    setLoading(true)
    try {
      const [ov, tk, lg, us] = await Promise.all([
        adminApi.getOverview(),
        adminApi.listTickets(statusFilter ? { status: statusFilter } : undefined),
        adminApi.listAuditLogs(),
        adminApi.listUsers(userSearch || undefined),
      ])
      setOverview(ov)
      setTickets(tk)
      setLogs(lg)
      setUsers(us)
    } finally {
      setLoading(false)
    }
  }, [isAdmin, statusFilter, userSearch])

  useEffect(() => {
    if (!isAdmin) return
    let active = true
    void Promise.resolve().then(async () => {
      if (active) await loadAll()
    })
    return () => {
      active = false
    }
  }, [isAdmin, loadAll])

  return {
    loading,
    overview,
    tickets,
    logs,
    users,
    statusFilter,
    setStatusFilter,
    userSearch,
    setUserSearch,
    refresh: loadAll,
  }
}
