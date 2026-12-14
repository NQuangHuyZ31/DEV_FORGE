import React from 'react'
import { Button, Checkbox, Input, Select, Space, Table, Typography } from 'antd'
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import type { ApiAssertionRule, ApiAssertionTarget } from '../types/apiClient'

const { Paragraph, Text } = Typography

export interface TestsTabProps {
  rules: ApiAssertionRule[]
  onChange: (next: ApiAssertionRule[]) => void
}

const TARGET_OPTIONS: Array<{ value: ApiAssertionTarget; label: string }> = [
  { value: 'status', label: 'Status Code ==' },
  { value: 'durationMs', label: 'Duration (ms) <=' },
  { value: 'bodyContains', label: 'Body Contains' },
  { value: 'jsonPathExists', label: 'JSONPath Exists' },
]

export const TestsTab: React.FC<TestsTabProps> = ({ rules, onChange }) => {
  const handleAdd = () => {
    onChange([...rules, { id: `tst-${Date.now()}`, enabled: true, target: 'status', expected: '200' }])
  }

  const handleUpdate = (id: string, patch: Partial<ApiAssertionRule>) => {
    onChange(rules.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="small">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Paragraph type="secondary" style={{ margin: 0 }}>
          Define automated response checks evaluated after each request.
        </Paragraph>
        <Button size="small" type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          Add Assertion
        </Button>
      </div>

      <Table<ApiAssertionRule>
        rowKey="id"
        dataSource={rules}
        pagination={false}
        size="small"
        scroll={{ x: true }}
        locale={{ emptyText: <Text type="secondary">No assertions configured</Text> }}
        columns={[
          {
            title: 'On',
            dataIndex: 'enabled',
            width: 52,
            render: (enabled: boolean, row) => (
              <Checkbox checked={enabled} onChange={(e) => handleUpdate(row.id, { enabled: e.target.checked })} />
            ),
          },
          {
            title: 'Check',
            dataIndex: 'target',
            width: 190,
            render: (target: ApiAssertionTarget, row) => (
              <Select
                size="small"
                value={target}
                style={{ width: '100%' }}
                options={TARGET_OPTIONS}
                onChange={(val) => handleUpdate(row.id, { target: val })}
              />
            ),
          },
          {
            title: 'Expected Value',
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
            title: 'Action',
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
