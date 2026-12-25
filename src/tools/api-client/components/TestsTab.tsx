import React from 'react'
import { Button, Checkbox, Input, Select, Space, Table, Typography } from 'antd'
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { ApiAssertionRule, ApiAssertionTarget } from '../types/apiClient'

const { Paragraph, Text } = Typography

export interface TestsTabProps {
  rules: ApiAssertionRule[]
  onChange: (next: ApiAssertionRule[]) => void
}

const TARGET_KEYS: Array<{ value: ApiAssertionTarget; key: string }> = [
  { value: 'status', key: 'apiClient.targetStatus' },
  { value: 'durationMs', key: 'apiClient.targetDuration' },
  { value: 'bodyContains', key: 'apiClient.targetBodyContains' },
  { value: 'jsonPathExists', key: 'apiClient.targetJsonPath' },
]

export const TestsTab: React.FC<TestsTabProps> = ({ rules, onChange }) => {
  const { t } = useTranslation()
  const targetOptions = TARGET_KEYS.map((o) => ({ value: o.value, label: t(o.key) }))
  const handleAdd = () => {
    onChange([...rules, { id: `tst-${Date.now()}`, enabled: true, target: 'status', expected: '200' }])
  }

  const handleUpdate = (id: string, patch: Partial<ApiAssertionRule>) => {
    onChange(rules.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }

  return (
    <Space orientation="vertical" style={{ width: '100%' }} size="small">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Paragraph type="secondary" style={{ margin: 0 }}>
          {t('apiClient.testsDesc')}
        </Paragraph>
        <Button size="small" type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          {t('apiClient.addAssertion')}
        </Button>
      </div>

      <Table<ApiAssertionRule>
        rowKey="id"
        dataSource={rules}
        pagination={false}
        size="small"
        scroll={{ x: true }}
        locale={{ emptyText: <Text type="secondary">{t('apiClient.noAssertions')}</Text> }}
        columns={[
          {
            title: t('apiClient.varOnCol'),
            dataIndex: 'enabled',
            width: 52,
            render: (enabled: boolean, row) => (
              <Checkbox checked={enabled} onChange={(e) => handleUpdate(row.id, { enabled: e.target.checked })} />
            ),
          },
          {
            title: t('apiClient.checkCol'),
            dataIndex: 'target',
            width: 190,
            render: (target: ApiAssertionTarget, row) => (
              <Select
                size="small"
                value={target}
                style={{ width: '100%' }}
                options={targetOptions}
                onChange={(val) => handleUpdate(row.id, { target: val })}
              />
            ),
          },
          {
            title: t('apiClient.expectedValueCol'),
            dataIndex: 'expected',
            render: (val: string, row) => (
              <Input
                size="small"
                value={val}
                placeholder={row.target === 'jsonPathExists' ? '$.id' : row.target === 'status' ? '200' : 'value'}
                onChange={(e) => handleUpdate(row.id, { expected: e.target.value })}
              />
            ),
          },
          {
            title: t('apiClient.varActionCol'),
            width: 72,
            render: (_val, row) => (
              <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => onChange(rules.filter((r) => r.id !== row.id))} />
            ),
          },
        ]}
      />
    </Space>
  )
}
