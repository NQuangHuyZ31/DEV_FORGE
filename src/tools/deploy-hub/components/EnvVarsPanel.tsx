import React, { useMemo, useState } from 'react'
import { Card, Segmented, Select, Space, Tag, Typography } from 'antd'
import { SwapOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { ResponsiveTable } from '@/core/components/common/ResponsiveTable'
import type { DeployEnvVar } from '../types/deploy'
import { EnvCompareTable, type CompareRow } from './EnvCompareTable'
import { EnvVarValueCell } from './EnvVarValueCell'

const { Text } = Typography

interface EnvVarsPanelProps {
  envVars: DeployEnvVar[]
  loading: boolean
}

export const EnvVarsPanel: React.FC<EnvVarsPanelProps> = ({ envVars, loading }) => {
  const { t } = useTranslation()
  const [mode, setMode] = useState<'list' | 'compare'>('list')
  const [targetFilter, setTargetFilter] = useState<string>('all')
  const [leftTarget, setLeftTarget] = useState<string>('production')
  const [rightTarget, setRightTarget] = useState<string>('preview')
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({})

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
    const keys = Array.from(new Set(envVars.map((v) => v.key))).sort()
    return keys.map((key) => {
      const left = envVars.find((v) => v.key === key && v.targets.includes(leftTarget))
      const right = envVars.find((v) => v.key === key && v.targets.includes(rightTarget))
      const status = !left
        ? 'missing_left'
        : !right
          ? 'missing_right'
          : left.value !== right.value && !left.masked && !right.masked
            ? 'different'
            : 'match'
      return { key, left, right, status }
    })
  }, [envVars, leftTarget, rightTarget])

  const renderValue = (row: DeployEnvVar) => (
    <EnvVarValueCell
      row={row}
      revealed={Boolean(revealedIds[row.id])}
      onToggleReveal={() => setRevealedIds((prev) => ({ ...prev, [row.id]: !prev[row.id] }))}
    />
  )

  return (
    <Card
      size="small"
      title={
        <Space wrap size="small">
          <Segmented
            size="small"
            value={mode}
            onChange={(v) => setMode(v as 'list' | 'compare')}
            options={[
              { label: t('deployHub.envListMode'), value: 'list' },
              { label: t('deployHub.envCompareMode'), value: 'compare', icon: <SwapOutlined /> },
            ]}
          />
          {mode === 'list' ? (
            <Select
              size="small"
              style={{ width: 150 }}
              value={targetFilter}
              onChange={setTargetFilter}
              options={[{ label: t('deployHub.allTargets'), value: 'all' }, ...allTargets.map((tgt) => ({ label: tgt, value: tgt }))]}
            />
          ) : (
            <Space size="small" wrap>
              <Select size="small" style={{ width: 120 }} value={leftTarget} onChange={setLeftTarget} options={allTargets.map((tgt) => ({ label: tgt, value: tgt }))} />
              <Text type="secondary">vs</Text>
              <Select size="small" style={{ width: 120 }} value={rightTarget} onChange={setRightTarget} options={allTargets.map((tgt) => ({ label: tgt, value: tgt }))} />
            </Space>
          )}
        </Space>
      }
      extra={mode === 'list' && filtered.length > 0 ? <CopyButton text={dotenvText} size="small" /> : null}
    >
      {mode === 'list' ? (
        <ResponsiveTable<DeployEnvVar>
          rowKey="id"
          loading={loading}
          dataSource={filtered}
          scroll={{ x: 640 }}
          pagination={{ pageSize: 15, hideOnSinglePage: true }}
          renderMobileCard={(row) => (
            <Space orientation="vertical" size={6} className="w-full">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <Text code className="break-all text-xs font-semibold">{row.key}</Text>
                <Space size={4} wrap>{row.targets.map((tgt) => <Tag key={tgt} color="blue" className="!m-0">{tgt}</Tag>)}</Space>
              </div>
              {renderValue(row)}
            </Space>
          )}
          columns={[
            { title: 'Key', dataIndex: 'key', width: 220, render: (k: string) => <Text code className="whitespace-nowrap">{k}</Text> },
            { title: 'Value', key: 'value', render: (_: unknown, row) => renderValue(row) },
            { title: t('deployHub.colTarget'), dataIndex: 'targets', width: 180, render: (targets: string[]) => <Space size={4} wrap>{targets.map((tgt) => <Tag key={tgt} color="blue">{tgt}</Tag>)}</Space> },
          ]}
        />
      ) : (
        <EnvCompareTable rows={compareRows} loading={loading} leftTarget={leftTarget} rightTarget={rightTarget} />
      )}
    </Card>
  )
}
