import React, { useMemo, useState } from 'react'
import { Button, Card, Segmented, Select, Space, Table, Tag, Typography } from 'antd'
import { EyeInvisibleOutlined, EyeOutlined, SwapOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import type { DeployEnvVar } from '../types/deploy'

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

  return (
    <Card
      size="small"
      title={
        <Space wrap>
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
              style={{ width: 160 }}
              value={targetFilter}
              onChange={setTargetFilter}
              options={[{ label: t('deployHub.allTargets'), value: 'all' }, ...allTargets.map((tgt) => ({ label: tgt, value: tgt }))]}
            />
          ) : (
            <Space size="small">
              <Select size="small" style={{ width: 130 }} value={leftTarget} onChange={setLeftTarget} options={allTargets.map((tgt) => ({ label: tgt, value: tgt }))} />
              <Text type="secondary">vs</Text>
              <Select size="small" style={{ width: 130 }} value={rightTarget} onChange={setRightTarget} options={allTargets.map((tgt) => ({ label: tgt, value: tgt }))} />
            </Space>
          )}
        </Space>
      }
      extra={mode === 'list' && filtered.length > 0 ? <CopyButton text={dotenvText} size="small" /> : null}
    >
      {mode === 'list' ? (
        <Table
          rowKey="id"
          loading={loading}
          dataSource={filtered}
          pagination={{ pageSize: 15, hideOnSinglePage: true }}
          columns={[
            { title: 'Key', dataIndex: 'key', render: (k: string) => <Text code>{k}</Text> },
            {
              title: 'Value',
              key: 'value',
              render: (_: unknown, row: DeployEnvVar) => {
                if (row.masked || row.value === null) {
                  return <Tag color="orange">{t('deployHub.maskedByProvider')}</Tag>
                }
                const visible = Boolean(revealedIds[row.id])
                return (
                  <Space size="small">
                    <Text code>{visible ? row.value : '••••••••••••'}</Text>
                    <Button
                      size="small"
                      type="text"
                      icon={visible ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                      onClick={() => setRevealedIds((prev) => ({ ...prev, [row.id]: !visible }))}
                    />
                  </Space>
                )
              },
            },
            {
              title: t('deployHub.colTarget'),
              dataIndex: 'targets',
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
          pagination={{ pageSize: 15, hideOnSinglePage: true }}
          columns={[
            { title: 'Key', dataIndex: 'key', render: (k: string) => <Text code>{k}</Text> },
            {
              title: leftTarget,
              key: 'left',
              render: (_: unknown, r) => (r.left ? <Tag color="green">{r.left.masked ? 'Secret' : 'Set'}</Tag> : <Tag color="red">Missing</Tag>),
            },
            {
              title: rightTarget,
              key: 'right',
              render: (_: unknown, r) => (r.right ? <Tag color="green">{r.right.masked ? 'Secret' : 'Set'}</Tag> : <Tag color="red">Missing</Tag>),
            },
            {
              title: t('deployHub.colStatus'),
              dataIndex: 'status',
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
