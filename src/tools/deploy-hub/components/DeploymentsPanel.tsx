import React, { useMemo, useState } from 'react'
import { Button, Checkbox, Popconfirm, Space, Tag, Tooltip, Typography, message } from 'antd'
import { DeleteOutlined, FileTextOutlined, LinkOutlined, RedoOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { ResponsiveTable } from '@/core/components/common/ResponsiveTable'
import { deployApi } from '../services/deployApi'
import type { DeployLogLine, DeploymentItem, DeployProvider } from '../types/deploy'
import { DeploymentFilterBar } from './DeploymentFilterBar'
import { DeploymentLogsDrawer } from './DeploymentLogsDrawer'

const { Text } = Typography
const MAX_BATCH_DELETE = 20

interface DeploymentsPanelProps {
  provider: DeployProvider
  projectId: string
  deployments: DeploymentItem[]
  loading: boolean
  hasMore?: boolean
  loadingMore?: boolean
  targetFilter?: string
  statusFilter?: string
  onFilterChange?: (next: { target?: string; status?: string }) => Promise<void>
  onReload: () => Promise<void>
  onLoadMore?: () => Promise<void>
  onRemoved?: (ids: string[]) => void
}

const statusColor = (status: string) =>
  ['ready', 'success', 'active'].includes(status) ? 'green'
    : ['error', 'failed', 'canceled'].includes(status) ? 'red'
      : ['building', 'queued', 'initializing'].includes(status) ? 'gold' : 'default'

export const DeploymentsPanel: React.FC<DeploymentsPanelProps> = ({
  provider, projectId, deployments, loading, hasMore = false, loadingMore = false,
  targetFilter: ctrlTarget, statusFilter: ctrlStatus, onFilterChange, onReload, onLoadMore, onRemoved,
}) => {
  const { t } = useTranslation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [logsLoading, setLogsLoading] = useState(false)
  const [activeDeploymentId, setActiveDeploymentId] = useState<string | null>(null)
  const [logs, setLogs] = useState<DeployLogLine[]>([])
  const [redeployingId, setRedeployingId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [localTarget, setLocalTarget] = useState('all')
  const [localStatus, setLocalStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const targetFilter = ctrlTarget ?? localTarget
  const statusFilter = ctrlStatus ?? localStatus
  const handleTargetChange = (v: string) => { setSelectedIds([]); setLocalTarget(v); if (onFilterChange) void onFilterChange({ target: v }) }
  const handleStatusChange = (v: string) => { setSelectedIds([]); setLocalStatus(v); if (onFilterChange) void onFilterChange({ status: v }) }

  const targets = useMemo(() => Array.from(new Set(['production', 'preview', ...deployments.map((d) => d.target).filter(Boolean)])), [deployments])
  const statuses = useMemo(() => Array.from(new Set(['ready', 'error', 'building', 'canceled', ...deployments.map((d) => d.status).filter(Boolean)])), [deployments])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return deployments.filter((d) =>
      (targetFilter === 'all' || d.target === targetFilter) &&
      (statusFilter === 'all' || d.status === statusFilter) &&
      (!q || d.commit_message.toLowerCase().includes(q) || d.branch.toLowerCase().includes(q) || d.commit_sha.toLowerCase().includes(q) || d.id.toLowerCase().includes(q)),
    )
  }, [deployments, targetFilter, statusFilter, search])

  const openLogs = async (id: string) => {
    setActiveDeploymentId(id); setDrawerOpen(true); setLogsLoading(true)
    try { setLogs(await deployApi.getLogs(provider, projectId, id)) }
    catch { setLogs([]); message.error(t('deployHub.logsError')) } finally { setLogsLoading(false) }
  }

  const triggerRedeploy = async (id: string) => {
    setRedeployingId(id)
    try { await deployApi.redeploy(provider, projectId, id); message.success(t('deployHub.redeploySuccess')); await onReload() }
    catch { message.error(t('deployHub.redeployError')) } finally { setRedeployingId(null) }
  }

  const runDelete = async (ids: string[]) => {
    if (ids.length === 0) return
    setDeleting(true)
    try {
      const res = await deployApi.deleteDeployments(provider, projectId, ids.slice(0, MAX_BATCH_DELETE))
      if (res.deleted.length > 0) message.success(t('deployHub.deleteSuccess', { count: res.deleted.length }))
      if (res.failed.length > 0) message.warning(t('deployHub.deletePartialError', { count: res.failed.length, reason: res.failed[0].error }))
      const deletedSet = new Set(res.deleted)
      setSelectedIds((prev) => prev.filter((id) => !deletedSet.has(id)))
      const remaining = filtered.filter((d) => !deletedSet.has(d.id)).length
      if (onRemoved) onRemoved(res.deleted); else await onReload()
      if (remaining === 0 && hasMore && onLoadMore) await onLoadMore()
    } catch { message.error(t('deployHub.deleteError')) } finally { setDeleting(false) }
  }

  const toggleSelected = (id: string, checked: boolean) =>
    setSelectedIds((prev) => checked ? (prev.includes(id) || prev.length >= MAX_BATCH_DELETE ? prev : [...prev, id]) : prev.filter((x) => x !== id))

  const renderActions = (row: DeploymentItem) => (
    <Space size="small" wrap>
      <Button size="small" icon={<FileTextOutlined />} onClick={() => void openLogs(row.id)}>{t('deployHub.logsBtn')}</Button>
      <Popconfirm title={t('deployHub.redeployConfirm')} onConfirm={() => void triggerRedeploy(row.id)}>
        <Button size="small" type="primary" ghost icon={<RedoOutlined />} loading={redeployingId === row.id}>{t('deployHub.redeployBtn')}</Button>
      </Popconfirm>
      <Popconfirm title={t('deployHub.deleteOneConfirm')} onConfirm={() => void runDelete([row.id])}>
        <Tooltip title={t('deployHub.deleteBtn')}>
          <Button size="small" danger icon={<DeleteOutlined />} aria-label={t('deployHub.deleteBtn')} loading={deleting} />
        </Tooltip>
      </Popconfirm>
      {row.url && <Button size="small" icon={<LinkOutlined />} href={row.url} target="_blank" />}
    </Space>
  )

  return (
    <>
      <DeploymentFilterBar
        targetFilter={targetFilter} statusFilter={statusFilter} search={search} targets={targets} statuses={statuses}
        filteredCount={filtered.length} totalCount={deployments.length} selectedCount={selectedIds.length} deleting={deleting}
        onTargetChange={handleTargetChange} onStatusChange={handleStatusChange} onSearchChange={setSearch}
        onSelectAllFiltered={() => setSelectedIds(filtered.slice(0, MAX_BATCH_DELETE).map((d) => d.id))}
        onClearSelection={() => setSelectedIds([])} onDeleteSelected={() => void runDelete(selectedIds)}
      />
      <ResponsiveTable<DeploymentItem>
        rowKey="id" loading={loading} dataSource={filtered} pagination={false} scroll={{ x: 820 }}
        rowSelection={{ selectedRowKeys: selectedIds, onChange: (keys) => setSelectedIds(keys.slice(0, MAX_BATCH_DELETE).map(String)) }}
        renderMobileCard={(row) => (
          <Space orientation="vertical" size={6} className="w-full">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <Space size={6}>
                <Checkbox checked={selectedIds.includes(row.id)} onChange={(e) => toggleSelected(row.id, e.target.checked)} aria-label={t('deployHub.selectDeployment')} />
                <Tag color={statusColor(row.status)} className="!m-0">{row.status.toUpperCase()}</Tag>
                <Tag color={row.target === 'production' ? 'blue' : 'default'} className="!m-0">{row.target}</Tag>
              </Space>
              <Text type="secondary" className="text-xs">{row.created_at ? new Date(row.created_at).toLocaleString() : '-'}</Text>
            </div>
            <Text strong className="text-xs block break-words">{row.commit_message || row.id.slice(0, 12)}</Text>
            {(row.branch || row.commit_sha) && <Text type="secondary" className="text-xs font-mono">{row.branch ? `${row.branch} ` : ''}{row.commit_sha}</Text>}
            <div className="pt-1">{renderActions(row)}</div>
          </Space>
        )}
        columns={[
          { title: t('deployHub.colStatus'), dataIndex: 'status', width: 110, render: (s: string) => <Tag color={statusColor(s)}>{s.toUpperCase()}</Tag> },
          { title: t('deployHub.colTarget'), dataIndex: 'target', width: 110, render: (tg: string) => <Tag color={tg === 'production' ? 'blue' : 'default'}>{tg}</Tag> },
          { title: t('deployHub.colCommit'), key: 'commit', ellipsis: true, render: (_: unknown, row: DeploymentItem) => (
            <Space orientation="vertical" size={0} className="max-w-md">
              <Text strong className="text-xs truncate block max-w-md">{row.commit_message || row.id.slice(0, 12)}</Text>
              <Text type="secondary" className="text-xs font-mono">{row.branch ? `${row.branch} ` : ''}{row.commit_sha}</Text>
            </Space>
          ) },
          { title: t('deployHub.colCreated'), dataIndex: 'created_at', width: 170, render: (v: string | null) => (v ? new Date(v).toLocaleString() : '-') },
          { title: t('deployHub.colActions'), key: 'actions', width: 270, render: (_: unknown, row: DeploymentItem) => renderActions(row) },
        ]}
      />
      {hasMore && onLoadMore && (
        <div className="flex justify-center mt-4"><Button loading={loadingMore} onClick={() => void onLoadMore()}>{t('deployHub.loadMoreBtn')}</Button></div>
      )}
      <DeploymentLogsDrawer open={drawerOpen} loading={logsLoading} deploymentId={activeDeploymentId} logs={logs} onClose={() => setDrawerOpen(false)} />
    </>
  )
}
