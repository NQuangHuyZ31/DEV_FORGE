import React, { useCallback, useEffect, useState } from 'react'
import { Button, Tabs } from 'antd'
import { ReloadOutlined, SafetyCertificateOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { NotFoundPage } from '@/core/components/common/NotFoundPage'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { useAuth } from '@/core/hooks/useAuth'
import { adminApi } from '@/core/services/admin/adminApi'
import type { AdminAuditLog, AdminOverview, AdminUserItem } from '@/core/types/admin'
import type { FeedbackTicket } from '@/core/types/feedback'
import { AdminAuditUsersTab } from './AdminAuditUsersTab'
import { AdminOverviewTab } from './AdminOverviewTab'
import { AdminTicketsTab } from './AdminTicketsTab'

export const AdminConsolePage: React.FC = () => {
  const { user } = useAuth()
  const { t } = useTranslation()
  const isAdmin = user?.role === 'admin'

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

  if (!isAdmin) {
    return <NotFoundPage />
  }

  return (
    <div className="tool-container">
      <ToolHeader
        title={t('admin.pageTitle')}
        description={t('admin.pageDesc')}
        extra={
          <Button icon={<ReloadOutlined />} loading={loading} onClick={() => void loadAll()}>
            {t('admin.refresh')}
          </Button>
        }
      />
      <Tabs
        style={{ marginTop: 12 }}
        items={[
          { key: 'overview', label: t('admin.tabOverview'), children: <AdminOverviewTab overview={overview} loading={loading} /> },
          {
            key: 'tickets',
            label: `${t('admin.tabTickets')} (${overview?.open_tickets ?? tickets.length})`,
            children: (
              <AdminTicketsTab
                tickets={tickets}
                loading={loading}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                onRefresh={() => void loadAll()}
              />
            ),
          },
          {
            key: 'audit',
            label: (
              <span>
                <SafetyCertificateOutlined /> {t('admin.tabAuditUsers')}
              </span>
            ),
            children: (
              <AdminAuditUsersTab
                logs={logs}
                users={users}
                loading={loading}
                userSearch={userSearch}
                onUserSearchChange={setUserSearch}
              />
            ),
          },
        ]}
      />
    </div>
  )
}
