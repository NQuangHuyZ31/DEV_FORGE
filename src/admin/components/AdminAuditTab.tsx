import React from 'react'
import { Card, Table, Tag } from 'antd'
import { useTranslation } from 'react-i18next'
import type { AdminAuditLog } from '../types/admin'

interface Props {
  logs: AdminAuditLog[]
  loading: boolean
}

export const AdminAuditTab: React.FC<Props> = ({ logs, loading }) => {
  const { t } = useTranslation()

  return (
    <Card size="small" title={t('admin.auditLogsTitle')}>
      <Table<AdminAuditLog>
        rowKey="id"
        size="small"
        loading={loading}
        dataSource={logs}
        scroll={{ x: 'max-content' }}
        pagination={{ pageSize: 15 }}
        columns={[
          { title: t('admin.colAction'), dataIndex: 'action', width: 170, render: (a: string) => <Tag color="purple">{a}</Tag> },
          { title: t('admin.colActor'), dataIndex: 'actor_email', width: 190, render: (e: string | null) => e || '—' },
          { title: t('admin.colTarget'), dataIndex: 'target', width: 140, render: (v: string | null) => v || '—' },
          { title: 'IP', dataIndex: 'ip_address', width: 130, render: (ip: string | null) => ip || '—' },
          {
            title: t('admin.colTime'),
            dataIndex: 'created_at',
            width: 170,
            render: (v: string | null) => (v ? new Date(v).toLocaleString() : '—'),
          },
        ]}
      />
    </Card>
  )
}
