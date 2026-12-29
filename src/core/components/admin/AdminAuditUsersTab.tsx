import React from 'react'
import { Card, Input, Space, Table, Tag } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { AdminAuditLog, AdminUserItem } from '@/core/types/admin'

interface Props {
  logs: AdminAuditLog[]
  users: AdminUserItem[]
  loading: boolean
  userSearch: string
  onUserSearchChange: (q: string) => void
}

export const AdminAuditUsersTab: React.FC<Props> = ({
  logs,
  users,
  loading,
  userSearch,
  onUserSearchChange,
}) => {
  const { t } = useTranslation()

  return (
    <Space orientation="vertical" size={16} className="w-full">
      <Card size="small" title={t('admin.auditLogsTitle')}>
        <Table<AdminAuditLog>
          rowKey="id"
          size="small"
          loading={loading}
          dataSource={logs}
          scroll={{ x: 'max-content' }}
          pagination={{ pageSize: 10 }}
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

      <Card
        size="small"
        title={t('admin.usersTitle')}
        extra={
          <Input
            allowClear
            size="small"
            prefix={<SearchOutlined />}
            placeholder={t('admin.searchUsers')}
            value={userSearch}
            onChange={(e) => onUserSearchChange(e.target.value)}
            style={{ width: 220 }}
          />
        }
      >
        <Table<AdminUserItem>
          rowKey="id"
          size="small"
          loading={loading}
          dataSource={users}
          scroll={{ x: 'max-content' }}
          pagination={{ pageSize: 10 }}
          columns={[
            { title: 'ID', dataIndex: 'id', width: 60 },
            { title: t('admin.colName'), dataIndex: 'name', width: 170 },
            { title: 'Email', dataIndex: 'email', width: 220 },
            {
              title: t('admin.colRole'),
              dataIndex: 'role',
              width: 100,
              render: (r: string) => <Tag color={r === 'admin' ? 'red' : 'default'}>{r}</Tag>,
            },
            {
              title: '2FA',
              dataIndex: 'two_factor_enabled',
              width: 80,
              render: (on: boolean) => <Tag color={on ? 'green' : 'default'}>{on ? 'ON' : 'OFF'}</Tag>,
            },
            {
              title: t('admin.colTime'),
              dataIndex: 'created_at',
              width: 170,
              render: (v: string | null) => (v ? new Date(v).toLocaleString() : '—'),
            },
          ]}
        />
      </Card>
    </Space>
  )
}
