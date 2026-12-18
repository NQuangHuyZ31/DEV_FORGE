import React, { useState } from 'react'
import { Button, Card, Empty, Grid, Popconfirm, Space, Spin, Table, Tag, Typography, message } from 'antd'
import { FileTextOutlined, LinkOutlined, RedoOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { deployApi } from '../services/deployApi'
import type { DeployLogLine, DeploymentItem, DeployProvider } from '../types/deploy'
import { DeploymentLogsDrawer } from './DeploymentLogsDrawer'

const { Text } = Typography
const { useBreakpoint } = Grid

interface DeploymentsPanelProps {
  provider: DeployProvider
  projectId: string
  deployments: DeploymentItem[]
  loading: boolean
  hasMore?: boolean
  loadingMore?: boolean
  onReload: () => Promise<void>
  onLoadMore?: () => Promise<void>
}

function statusColor(status: string): string {
  if (['ready', 'success', 'active'].includes(status)) return 'green'
  if (['error', 'failed', 'canceled'].includes(status)) return 'red'
  if (['building', 'queued', 'initializing'].includes(status)) return 'gold'
  return 'default'
}

export const DeploymentsPanel: React.FC<DeploymentsPanelProps> = ({
  provider,
  projectId,
  deployments,
  loading,
  hasMore = false,
  loadingMore = false,
  onReload,
  onLoadMore,
}) => {
  const { t } = useTranslation()
  const screens = useBreakpoint()
  const isMobile = screens.md === false

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [logsLoading, setLogsLoading] = useState(false)
  const [activeDeploymentId, setActiveDeploymentId] = useState<string | null>(null)
  const [logs, setLogs] = useState<DeployLogLine[]>([])
  const [redeployingId, setRedeployingId] = useState<string | null>(null)

  const openLogs = async (deploymentId: string) => {
    setActiveDeploymentId(deploymentId)
    setDrawerOpen(true)
    setLogsLoading(true)
    try {
      setLogs(await deployApi.getLogs(provider, projectId, deploymentId))
    } catch {
      setLogs([])
      message.error(t('deployHub.logsError'))
    } finally {
      setLogsLoading(false)
    }
  }

  const triggerRedeploy = async (deploymentId: string) => {
    setRedeployingId(deploymentId)
    try {
      await deployApi.redeploy(provider, projectId, deploymentId)
      message.success(t('deployHub.redeploySuccess'))
      await onReload()
    } catch {
      message.error(t('deployHub.redeployError'))
    } finally {
      setRedeployingId(null)
    }
  }

  const renderActions = (row: DeploymentItem) => (
    <Space size="small" wrap>
      <Button size="small" icon={<FileTextOutlined />} onClick={() => void openLogs(row.id)}>
        {t('deployHub.logsBtn')}
      </Button>
      <Popconfirm title={t('deployHub.redeployConfirm')} onConfirm={() => void triggerRedeploy(row.id)}>
        <Button size="small" type="primary" ghost icon={<RedoOutlined />} loading={redeployingId === row.id}>
          {t('deployHub.redeployBtn')}
        </Button>
      </Popconfirm>
      {row.url && <Button size="small" icon={<LinkOutlined />} href={row.url} target="_blank" />}
    </Space>
  )

  return (
    <>
      {isMobile ? (
        loading ? (
          <div className="flex justify-center py-8"><Spin /></div>
        ) : deployments.length === 0 ? (
          <Empty />
        ) : (
          <Space orientation="vertical" size="small" className="w-full">
            {deployments.map((row) => (
              <Card key={row.id} size="small">
                <Space orientation="vertical" size={6} className="w-full">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <Space size={4}>
                      <Tag color={statusColor(row.status)} className="!m-0">{row.status.toUpperCase()}</Tag>
                      <Tag color={row.target === 'production' ? 'blue' : 'default'} className="!m-0">{row.target}</Tag>
                    </Space>
                    <Text type="secondary" className="text-xs">
                      {row.created_at ? new Date(row.created_at).toLocaleString() : '-'}
                    </Text>
                  </div>
                  <Text strong className="text-xs block break-words">
                    {row.commit_message || row.id.slice(0, 12)}
                  </Text>
                  {(row.branch || row.commit_sha) && (
                    <Text type="secondary" className="text-xs font-mono">
                      {row.branch ? `${row.branch} ` : ''}{row.commit_sha}
                    </Text>
                  )}
                  <div className="pt-1">{renderActions(row)}</div>
                </Space>
              </Card>
            ))}
          </Space>
        )
      ) : (
        <Table
          rowKey="id"
          loading={loading}
          dataSource={deployments}
          pagination={false}
          scroll={{ x: 760 }}
          columns={[
            {
              title: t('deployHub.colStatus'),
              dataIndex: 'status',
              width: 110,
              render: (status: string) => <Tag color={statusColor(status)}>{status.toUpperCase()}</Tag>,
            },
            {
              title: t('deployHub.colTarget'),
              dataIndex: 'target',
              width: 110,
              render: (target: string) => <Tag color={target === 'production' ? 'blue' : 'default'}>{target}</Tag>,
            },
            {
              title: t('deployHub.colCommit'),
              key: 'commit',
              ellipsis: true,
              render: (_: unknown, row: DeploymentItem) => (
                <Space orientation="vertical" size={0} className="max-w-md">
                  <Text strong className="text-xs truncate block max-w-md">{row.commit_message || row.id.slice(0, 12)}</Text>
                  <Text type="secondary" className="text-xs font-mono">
                    {row.branch ? `${row.branch} ` : ''}{row.commit_sha}
                  </Text>
                </Space>
              ),
            },
            {
              title: t('deployHub.colCreated'),
              dataIndex: 'created_at',
              width: 170,
              render: (v: string | null) => (v ? new Date(v).toLocaleString() : '-'),
            },
            {
              title: t('deployHub.colActions'),
              key: 'actions',
              width: 240,
              render: (_: unknown, row: DeploymentItem) => renderActions(row),
            },
          ]}
        />
      )}
      {hasMore && onLoadMore && (
        <div className="flex justify-center mt-4">
          <Button loading={loadingMore} onClick={() => void onLoadMore()}>
            {t('deployHub.loadMoreBtn')}
          </Button>
        </div>
      )}
      <DeploymentLogsDrawer
        open={drawerOpen}
        loading={logsLoading}
        deploymentId={activeDeploymentId}
        logs={logs}
        onClose={() => setDrawerOpen(false)}
      />
    </>
  )
}
