import React, { useMemo, useState } from 'react'
import { Button, Card, Empty, Grid, Segmented, Select, Space, Spin, Table, Tag, Typography } from 'antd'
import { EyeInvisibleOutlined, EyeOutlined, SwapOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import type { DeployEnvVar } from '../types/deploy'

const { Text } = Typography
const { useBreakpoint } = Grid

interface EnvVarsPanelProps {
  envVars: DeployEnvVar[]
  loading: boolean
}

export const EnvVarsPanel: React.FC<EnvVarsPanelProps> = ({ envVars, loading }) => {
  const { t } = useTranslation()
  const screens = useBreakpoint()
  const isMobile = screens.md === false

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

  const compareRows = useMemo(() => {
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

  const renderValueCell = (row: DeployEnvVar) => {
    if (row.masked || row.value === null) {
      return <Tag color="orange">{t('deployHub.maskedByProvider')}</Tag>
    }
    const visible = Boolean(revealedIds[row.id])
    const displayVal = visible ? row.value : '••••••••••••'
    return (
      <div className="flex items-center gap-1.5 min-w-0 max-w-full">
        <Text
          code
          className="inline-block max-w-[200px] sm:max-w-[340px] truncate align-middle"
          title={visible ? row.value : undefined}
        >
          {displayVal}
        </Text>
        <Button
          size="small"
          type="text"
          icon={visible ? <EyeInvisibleOutlined /> : <EyeOutlined />}
          onClick={() => setRevealedIds((prev) => ({ ...prev, [row.id]: !visible }))}
        />
        <CopyButton text={row.value} size="small" />
      </div>
    )
  }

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
      {isMobile ? (
        loading ? (
          <div className="flex justify-center py-8"><Spin /></div>
        ) : mode === 'list' ? (
          filtered.length === 0 ? <Empty /> : (
            <Space orientation="vertical" size="small" className="w-full">
              {filtered.map((row) => (
                <Card key={row.id} size="small" type="inner">
                  <Space orientation="vertical" size={6} className="w-full">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <Text code className="break-all text-xs font-semibold">{row.key}</Text>
                      <Space size={4} wrap>{row.targets.map((tgt) => <Tag key={tgt} color="blue" className="!m-0">{tgt}</Tag>)}</Space>
                    </div>
                    {renderValueCell(row)}
                  </Space>
                </Card>
              ))}
            </Space>
          )
        ) : compareRows.length === 0 ? (
          <Empty />
        ) : (
          <Space orientation="vertical" size="small" className="w-full">
            {compareRows.map((r) => (
              <Card key={r.key} size="small" type="inner">
                <Space orientation="vertical" size={6} className="w-full">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <Text code className="break-all text-xs font-semibold">{r.key}</Text>
                    <Tag color={r.status === 'match' ? 'green' : r.status === 'different' ? 'gold' : 'red'} className="!m-0">
                      {r.status.replace('_', ' ').toUpperCase()}
                    </Tag>
                  </div>
                  <Space size="small" wrap className="text-xs">
                    <span>{leftTarget}: {r.left ? <Tag color="green">{r.left.masked ? 'Secret' : 'Set'}</Tag> : <Tag color="red">Missing</Tag>}</span>
                    <span>{rightTarget}: {r.right ? <Tag color="green">{r.right.masked ? 'Secret' : 'Set'}</Tag> : <Tag color="red">Missing</Tag>}</span>
                  </Space>
                </Space>
              </Card>
            ))}
          </Space>
        )
      ) : mode === 'list' ? (
        <Table
          rowKey="id"
          loading={loading}
          dataSource={filtered}
          scroll={{ x: 640 }}
          pagination={{ pageSize: 15, hideOnSinglePage: true }}
          columns={[
            {
              title: 'Key',
              dataIndex: 'key',
              width: 220,
              render: (k: string) => <Text code className="whitespace-nowrap">{k}</Text>,
            },
            {
              title: 'Value',
              key: 'value',
              render: (_: unknown, row: DeployEnvVar) => renderValueCell(row),
            },
            {
              title: t('deployHub.colTarget'),
              dataIndex: 'targets',
              width: 180,
              render: (targets: string[]) => (
                <Space size={4} wrap>{targets.map((tgt) => <Tag key={tgt} color="blue">{tgt}</Tag>)}</Space>
              ),
            },
          ]}
        />
      ) : (
        <Table
          rowKey="key"
          loading={loading}
          dataSource={compareRows}
          scroll={{ x: 620 }}
          pagination={{ pageSize: 15, hideOnSinglePage: true }}
          columns={[
            { title: 'Key', dataIndex: 'key', width: 220, render: (k: string) => <Text code className="whitespace-nowrap">{k}</Text> },
            {
              title: leftTarget,
              key: 'left',
              width: 120,
              render: (_: unknown, r) => (r.left ? <Tag color="green">{r.left.masked ? 'Secret' : 'Set'}</Tag> : <Tag color="red">Missing</Tag>),
            },
            {
              title: rightTarget,
              key: 'right',
              width: 120,
              render: (_: unknown, r) => (r.right ? <Tag color="green">{r.right.masked ? 'Secret' : 'Set'}</Tag> : <Tag color="red">Missing</Tag>),
            },
            {
              title: t('deployHub.colStatus'),
              dataIndex: 'status',
              width: 140,
              render: (st: string) => (
                <Tag color={st === 'match' ? 'green' : st === 'different' ? 'gold' : 'red'}>
                  {st.replace('_', ' ').toUpperCase()}
                </Tag>
              ),
            },
          ]}
        />
      )}
    </Card>
  )
}
