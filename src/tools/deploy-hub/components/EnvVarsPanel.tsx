import React, { useMemo, useState } from 'react'
import { Button, Card, Popconfirm, Segmented, Select, Space, Tag, Tooltip, Typography, message } from 'antd'
import { DeleteOutlined, EditOutlined, PlusOutlined, SwapOutlined, UploadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { ResponsiveTable } from '@/core/components/common/ResponsiveTable'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { deployApi } from '../services/deployApi'
import type { DeployEnvVar, DeployProvider } from '../types/deploy'
import { EnvCompareTable, type CompareRow } from './EnvCompareTable'
import { EnvImportModal } from './EnvImportModal'
import { EnvVarModal } from './EnvVarModal'
import { EnvVarValueCell } from './EnvVarValueCell'

const { Text } = Typography

interface EnvVarsPanelProps {
  envVars: DeployEnvVar[]
  loading: boolean
  provider?: DeployProvider
  projectId?: string
  onReload?: () => Promise<void>
}

export const EnvVarsPanel: React.FC<EnvVarsPanelProps> = ({ envVars, loading, provider, projectId, onReload }) => {
  const { t } = useTranslation()
  const [mode, setMode] = useState<'list' | 'compare'>('list')
  const [targetFilter, setTargetFilter] = useState('all')
  const [leftTarget, setLeftTarget] = useState('production')
  const [rightTarget, setRightTarget] = useState('preview')
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({})
  const [modalOpen, setModalOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [editingEnv, setEditingEnv] = useState<DeployEnvVar | null>(null)
  const canEdit = provider === 'vercel' && Boolean(projectId && onReload)

  const allTargets = useMemo(() => {
    const set = new Set<string>(['production', 'preview'])
    envVars.forEach((v) => v.targets.forEach((tgt) => set.add(tgt)))
    return Array.from(set)
  }, [envVars])

  const filtered = useMemo(
    () => (targetFilter === 'all' ? envVars : envVars.filter((v) => v.targets.includes(targetFilter))),
    [envVars, targetFilter],
  )
  const dotenvText = useMemo(
    () => filtered.map((v) => `${v.key}=${v.masked || v.value === null ? '' : v.value}`).join('\n'),
    [filtered],
  )

  const compareRows = useMemo<CompareRow[]>(() => {
    return Array.from(new Set(envVars.map((v) => v.key))).sort().map((key) => {
      const left = envVars.find((v) => v.key === key && v.targets.includes(leftTarget))
      const right = envVars.find((v) => v.key === key && v.targets.includes(rightTarget))
      const status = !left ? 'missing_left' : !right ? 'missing_right'
        : left.value !== right.value && !left.masked && !right.masked ? 'different' : 'match'
      return { key, left, right, status }
    })
  }, [envVars, leftTarget, rightTarget])

  const handleDelete = async (envId: string) => {
    if (!provider || !projectId || !onReload) return
    try { await deployApi.deleteEnvVar(provider, projectId, envId); message.success(t('deployHub.envCrud.deleteSuccess')); await onReload() }
    catch (err) { message.error(extractApiErrorMessage(err, t('deployHub.envCrud.deleteError'))) }
  }

  const renderValue = (row: DeployEnvVar) => (
    <EnvVarValueCell row={row} revealed={Boolean(revealedIds[row.id])} onToggleReveal={() => setRevealedIds((p) => ({ ...p, [row.id]: !p[row.id] }))} />
  )

  const renderActions = (row: DeployEnvVar) => canEdit && (
    <Space size={4}>
      <Tooltip title={t('deployHub.editSettings.openBtn')}>
        <Button size="small" icon={<EditOutlined />} onClick={() => { setEditingEnv(row); setModalOpen(true) }} />
      </Tooltip>
      <Popconfirm title={t('deployHub.envCrud.deleteConfirm', { key: row.key })} onConfirm={() => void handleDelete(row.id)}>
        <Button size="small" danger icon={<DeleteOutlined />} />
      </Popconfirm>
    </Space>
  )

  return (
    <Card
      size="small"
      title={
        <Space wrap size="small">
          <Segmented size="small" value={mode} onChange={(v) => setMode(v as 'list' | 'compare')} options={[
            { label: t('deployHub.envListMode'), value: 'list' },
            { label: t('deployHub.envCompareMode'), value: 'compare', icon: <SwapOutlined /> },
          ]} />
          {mode === 'list' ? (
            <Select size="small" style={{ width: 150 }} value={targetFilter} onChange={setTargetFilter} options={[{ label: t('deployHub.allTargets'), value: 'all' }, ...allTargets.map((tgt) => ({ label: tgt, value: tgt }))]} />
          ) : (
            <Space size="small" wrap>
              <Select size="small" style={{ width: 120 }} value={leftTarget} onChange={setLeftTarget} options={allTargets.map((tgt) => ({ label: tgt, value: tgt }))} />
              <Text type="secondary">vs</Text>
              <Select size="small" style={{ width: 120 }} value={rightTarget} onChange={setRightTarget} options={allTargets.map((tgt) => ({ label: tgt, value: tgt }))} />
            </Space>
          )}
        </Space>
      }
      extra={
        <Space size="small" wrap>
          {mode === 'list' && filtered.length > 0 && <CopyButton text={dotenvText} size="small" />}
          {canEdit && (
            <>
              <Button size="small" icon={<UploadOutlined />} onClick={() => setImportOpen(true)}>{t('deployHub.envImport.openBtn')}</Button>
              <Button size="small" type="primary" icon={<PlusOutlined />} onClick={() => { setEditingEnv(null); setModalOpen(true) }}>{t('deployHub.envCrud.addBtn')}</Button>
            </>
          )}
        </Space>
      }
    >
      {mode === 'list' ? (
        <ResponsiveTable<DeployEnvVar>
          rowKey="id" loading={loading} dataSource={filtered} scroll={{ x: 700 }} pagination={{ pageSize: 15, hideOnSinglePage: true }}
          renderMobileCard={(row) => (
            <Space orientation="vertical" size={6} className="w-full">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <Text code className="break-all text-xs font-semibold">{row.key}</Text>
                <Space size={4} wrap>{row.targets.map((tgt) => <Tag key={tgt} color="blue" className="!m-0">{tgt}</Tag>)}</Space>
              </div>
              {renderValue(row)}
              {canEdit && <div className="pt-1">{renderActions(row)}</div>}
            </Space>
          )}
          columns={[
            { title: 'Key', dataIndex: 'key', width: 220, render: (k: string) => <Text code className="whitespace-nowrap">{k}</Text> },
            { title: 'Value', key: 'value', render: (_: unknown, row) => renderValue(row) },
            { title: t('deployHub.colTarget'), dataIndex: 'targets', width: 170, render: (targets: string[]) => <Space size={4} wrap>{targets.map((tgt) => <Tag key={tgt} color="blue">{tgt}</Tag>)}</Space> },
            ...(canEdit ? [{ title: t('deployHub.colActions'), key: 'actions', width: 100, render: (_: unknown, row: DeployEnvVar) => renderActions(row) }] : []),
          ]}
        />
      ) : (
        <EnvCompareTable rows={compareRows} loading={loading} leftTarget={leftTarget} rightTarget={rightTarget} />
      )}
      {canEdit && projectId && onReload && (
        <>
          <EnvVarModal open={modalOpen} provider={provider} projectId={projectId} editingEnv={editingEnv} onClose={() => setModalOpen(false)} onSaved={onReload} />
          <EnvImportModal open={importOpen} provider={provider} projectId={projectId} onClose={() => setImportOpen(false)} onImported={onReload} />
        </>
      )}
    </Card>
  )
}
