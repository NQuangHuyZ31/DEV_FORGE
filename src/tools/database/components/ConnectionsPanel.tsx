import React, { useState } from 'react'
import { Alert, Button, Card, Popconfirm, Space, Tag, Typography, message } from 'antd'
import { DeleteOutlined, EditOutlined, PlusOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { ResponsiveTable } from '@/core/components/common/ResponsiveTable'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { databaseApi } from '../services/databaseApi'
import type { DbConnectionItem } from '../types/database'
import { ConnectionModal } from './ConnectionModal'

const { Text } = Typography

export interface ConnectionsPanelProps {
  connections: DbConnectionItem[]
  loading: boolean
  onRefresh: () => Promise<void>
}

export const ConnectionsPanel: React.FC<ConnectionsPanelProps> = ({ connections, loading, onRefresh }) => {
  const { t } = useTranslation()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<DbConnectionItem | null>(null)
  const [testingId, setTestingId] = useState<number | null>(null)

  const handleTest = async (id: number) => {
    setTestingId(id)
    try {
      const res = await databaseApi.testConnection({ connection_id: id })
      message.success(t('dbStudio.testSuccess', { ms: res.latency_ms, version: res.server_version }))
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('dbStudio.testError')))
    } finally { setTestingId(null) }
  }

  const handleDelete = async (id: number) => {
    try {
      await databaseApi.deleteConnection(id)
      message.success(t('dbStudio.deleteSuccess'))
      await onRefresh()
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('dbStudio.deleteError')))
    }
  }

  const renderActions = (row: DbConnectionItem) => (
    <Space size="small" wrap>
      <Button size="small" icon={<ThunderboltOutlined />} loading={testingId === row.id} onClick={() => void handleTest(row.id)}>
        {t('dbStudio.testBtn')}
      </Button>
      <Button size="small" icon={<EditOutlined />} onClick={() => { setEditing(row); setModalOpen(true) }} />
      <Popconfirm title={t('dbStudio.deleteConfirm', { name: row.name })} onConfirm={() => void handleDelete(row.id)}>
        <Button size="small" danger icon={<DeleteOutlined />} />
      </Popconfirm>
    </Space>
  )

  return (
    <Space orientation="vertical" size="middle" className="w-full">
      <Alert type="info" showIcon title={t('dbStudio.securityNotice')} />
      <Card
        size="small"
        title={t('dbStudio.savedConnectionsTitle', { count: connections.length })}
        extra={
          <Button size="small" type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true) }}>
            {t('dbStudio.addConnBtn')}
          </Button>
        }
      >
        <ResponsiveTable<DbConnectionItem>
          rowKey="id"
          loading={loading}
          dataSource={connections}
          pagination={false}
          renderMobileCard={(row) => (
            <Space orientation="vertical" size={6} className="w-full">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Text strong>{row.name}</Text>
                <Tag color={row.driver === 'pgsql' ? 'purple' : 'blue'} className="!m-0">{row.driver.toUpperCase()}</Tag>
              </div>
              <Text type="secondary" className="text-xs font-mono break-all">{row.host}:{row.port}/{row.database_name}</Text>
              {renderActions(row)}
            </Space>
          )}
          columns={[
            { title: t('dbStudio.connName'), dataIndex: 'name', render: (v: string) => <Text strong>{v}</Text> },
            { title: t('dbStudio.driver'), dataIndex: 'driver', width: 100, render: (d: string) => <Tag color={d === 'pgsql' ? 'purple' : 'blue'}>{d.toUpperCase()}</Tag> },
            { title: 'Endpoint', key: 'endpoint', render: (_: unknown, r) => <Text code className="text-xs">{r.host}:{r.port}/{r.database_name}</Text> },
            { title: t('dbStudio.username'), dataIndex: 'username', width: 140 },
            { title: t('deployHub.colActions'), key: 'actions', width: 200, render: (_: unknown, r) => renderActions(r) },
          ]}
        />
      </Card>
      <ConnectionModal open={modalOpen} editing={editing} onClose={() => setModalOpen(false)} onSaved={onRefresh} />
    </Space>
  )
}
