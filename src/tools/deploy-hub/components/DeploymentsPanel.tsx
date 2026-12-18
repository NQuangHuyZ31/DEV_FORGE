import React, { useState } from 'react'
import { Button, Popconfirm, Space, Table, Tag, Typography, message } from 'antd'
import { FileTextOutlined, LinkOutlined, RedoOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { deployApi } from '../services/deployApi'
import type { DeployLogLine, DeploymentItem, DeployProvider } from '../types/deploy'
import { DeploymentLogsDrawer } from './DeploymentLogsDrawer'

const { Text } = Typography

interface DeploymentsPanelProps {
  provider: DeployProvider
  projectId: string
  deployments: DeploymentItem[]
  loading: boolean
  onReload: () => Promise<void>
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
  onReload,
}) => {
  const { t } = useTranslation()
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

  return (
    <>
      <Table
        rowKey="id"
        loading={loading}
        dataSource={deployments}
        pagination={{ pageSize: 10, hideOnSinglePage: true }}
        scroll={{ x: 720 }}
        columns={[
          {
            title: t('deployHub.colStatus'),
            dataIndex: 'status',
            width: 120,
            render: (status: string) => <Tag color={statusColor(status)}>{status.toUpperCase()}</Tag>,
          },
          {
            title: t('deployHub.colTarget'),
            dataIndex: 'target',
            width: 120,
            render: (target: string) => <Tag color={target === 'production' ? 'blue' : 'default'}>{target}</Tag>,
          },
          {
            title: t('deployHub.colCommit'),
            key: 'commit',
            render: (_: unknown, row: DeploymentItem) => (
              <Space orientation="vertical" size={0}>
                <Text strong className="text-xs">{row.commit_message || row.id.slice(0, 12)}</Text>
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
            render: (_: unknown, row: DeploymentItem) => (
              <Space size="small">
                <Button size="small" icon={<FileTextOutlined />} onClick={() => void openLogs(row.id)}>
                  {t('deployHub.logsBtn')}
                </Button>
                <Popconfirm
                  title={t('deployHub.redeployConfirm')}
                  onConfirm={() => void triggerRedeploy(row.id)}
                >
                  <Button size="small" type="primary" ghost icon={<RedoOutlined />} loading={redeployingId === row.id}>
                    {t('deployHub.redeployBtn')}
                  </Button>
                </Popconfirm>
                {row.url && (
                  <Button size="small" icon={<LinkOutlined />} href={row.url} target="_blank" />
                )}
              </Space>
            ),
          },
        ]}
      />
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
