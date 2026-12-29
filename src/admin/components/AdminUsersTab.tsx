import React from 'react'
import { Card, Input, Table, Tag } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { AdminUserItem } from '../types/admin'

interface Props {
  users: AdminUserItem[]
  loading: boolean
  userSearch: string
  onUserSearchChange: (q: string) => void
}

export const AdminUsersTab: React.FC<Props> = ({ users, loading, userSearch, onUserSearchChange }) => {
  const { t } = useTranslation()

  return (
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
        pagination={{ pageSize: 15 }}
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
  )
}
