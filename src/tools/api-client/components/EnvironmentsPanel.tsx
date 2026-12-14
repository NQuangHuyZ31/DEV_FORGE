import React from 'react'
import { Button, Card, Checkbox, Input, Space, Table, Typography } from 'antd'
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import type { ApiEnvVar } from '../types/apiClient'

const { Paragraph, Text } = Typography

export interface EnvironmentsPanelProps {
  vars: ApiEnvVar[]
  onChange: (next: ApiEnvVar[]) => void
}

export const EnvironmentsPanel: React.FC<EnvironmentsPanelProps> = ({ vars, onChange }) => {
  const handleAdd = () => {
    onChange([...vars, { id: `env-${Date.now()}`, key: '', value: '', enabled: true }])
  }

  const handleUpdate = (id: string, patch: Partial<ApiEnvVar>) => {
    onChange(vars.map((v) => (v.id === id ? { ...v, ...patch } : v)))
  }

  return (
    <Card
      title={<Text strong>Environment Variables ({vars.length})</Text>}
      extra={
        <Button size="small" type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          Add Variable
        </Button>
      }
    >
      <Paragraph type="secondary">
        Use <Text code>{'{{variableName}}'}</Text> inside URL, Params, Headers, Body, or Auth fields.
      </Paragraph>

      <Table<ApiEnvVar>
        rowKey="id"
        dataSource={vars}
        pagination={false}
        size="small"
        scroll={{ x: true }}
        columns={[
          {
            title: 'On',
            dataIndex: 'enabled',
            width: 56,
            render: (enabled: boolean, row) => (
              <Checkbox checked={enabled} onChange={(e) => handleUpdate(row.id, { enabled: e.target.checked })} />
            ),
          },
          {
            title: 'Variable Key',
            dataIndex: 'key',
            render: (val: string, row) => (
              <Input size="small" value={val} placeholder="baseUrl" onChange={(e) => handleUpdate(row.id, { key: e.target.value })} />
            ),
          },
          {
            title: 'Value',
            dataIndex: 'value',
            render: (val: string, row) => (
              <Input size="small" value={val} placeholder="https://api.example.com" onChange={(e) => handleUpdate(row.id, { value: e.target.value })} />
            ),
          },
          {
            title: 'Action',
            width: 72,
            render: (_val, row) => (
              <Space>
                <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => onChange(vars.filter((v) => v.id !== row.id))} />
              </Space>
            ),
          },
        ]}
      />
    </Card>
  )
}
