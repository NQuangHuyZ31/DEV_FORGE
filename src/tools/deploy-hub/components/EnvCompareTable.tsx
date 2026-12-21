import React from 'react'
import { Space, Tag, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { ResponsiveTable } from '@/core/components/common/ResponsiveTable'
import type { DeployEnvVar } from '../types/deploy'

const { Text } = Typography

export interface CompareRow {
  key: string
  left?: DeployEnvVar
  right?: DeployEnvVar
  status: 'missing_left' | 'missing_right' | 'different' | 'match'
}

export interface EnvCompareTableProps {
  rows: CompareRow[]
  loading: boolean
  leftTarget: string
  rightTarget: string
}

const statusColor = (st: CompareRow['status']) =>
  st === 'match' ? 'green' : st === 'different' ? 'gold' : 'red'

const renderPresence = (entry?: DeployEnvVar) =>
  entry ? <Tag color="green">{entry.masked ? 'Secret' : 'Set'}</Tag> : <Tag color="red">Missing</Tag>

export const EnvCompareTable: React.FC<EnvCompareTableProps> = ({
  rows,
  loading,
  leftTarget,
  rightTarget,
}) => {
  const { t } = useTranslation()

  return (
    <ResponsiveTable<CompareRow>
      rowKey="key"
      loading={loading}
      dataSource={rows}
      scroll={{ x: 620 }}
      pagination={{ pageSize: 15, hideOnSinglePage: true }}
      renderMobileCard={(r) => (
        <Space orientation="vertical" size={6} className="w-full">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <Text code className="break-all text-xs font-semibold">{r.key}</Text>
            <Tag color={statusColor(r.status)} className="!m-0">{r.status.replace('_', ' ').toUpperCase()}</Tag>
          </div>
          <Space size="small" wrap className="text-xs">
            <span>{leftTarget}: {renderPresence(r.left)}</span>
            <span>{rightTarget}: {renderPresence(r.right)}</span>
          </Space>
        </Space>
      )}
      columns={[
        { title: 'Key', dataIndex: 'key', width: 220, render: (k: string) => <Text code className="whitespace-nowrap">{k}</Text> },
        { title: leftTarget, key: 'left', width: 120, render: (_: unknown, r) => renderPresence(r.left) },
        { title: rightTarget, key: 'right', width: 120, render: (_: unknown, r) => renderPresence(r.right) },
        { title: t('deployHub.colStatus'), dataIndex: 'status', width: 140, render: (st: CompareRow['status']) => <Tag color={statusColor(st)}>{st.replace('_', ' ').toUpperCase()}</Tag> },
      ]}
    />
  )
}
