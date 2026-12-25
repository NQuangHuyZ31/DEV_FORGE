import React, { useState } from 'react'
import { Button, Card, Checkbox, Input, Select, Space, Table, Tag, Typography } from 'antd'
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { ApiEnvVar, ApiEnvironmentProfile } from '../types/apiClient'

const { Paragraph, Text } = Typography

export interface EnvironmentsPanelProps {
  profiles: ApiEnvironmentProfile[]
  activeProfile: ApiEnvironmentProfile
  syncMode: 'cloud' | 'local'
  onSelectProfile: (id: string) => void
  onCreateProfile: (name: string) => void
  onDeleteProfile: (id: string) => void
  onChangeVariables: (next: ApiEnvVar[]) => void
}

export const EnvironmentsPanel: React.FC<EnvironmentsPanelProps> = (props) => {
  const { t } = useTranslation()
  const [newProfileName, setNewProfileName] = useState('')
  const vars = props.activeProfile.variables

  const handleAddVar = () => {
    props.onChangeVariables([...vars, { id: `env-${Date.now()}`, key: '', value: '', enabled: true }])
  }

  const handleUpdateVar = (id: string, patch: Partial<ApiEnvVar>) => {
    props.onChangeVariables(vars.map((v) => (v.id === id ? { ...v, ...patch } : v)))
  }

  return (
    <Card
      title={
        <Space wrap>
          <Text strong>{t('apiClient.envsTitle', { count: props.profiles.length })}</Text>
          <Tag color={props.syncMode === 'cloud' ? 'green' : 'default'}>
            {props.syncMode === 'cloud' ? t('notes.cloudSynced') : t('notes.localStorage')}
          </Tag>
        </Space>
      }
      extra={
        <Button size="small" type="primary" icon={<PlusOutlined />} onClick={handleAddVar}>
          {t('apiClient.addVar')}
        </Button>
      }
    >
      <Space orientation="vertical" style={{ width: '100%' }} size="middle">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Space wrap>
            <Text strong>{t('apiClient.activeProfile')}</Text>
            <Select
              size="small"
              value={props.activeProfile.id}
              onChange={props.onSelectProfile}
              style={{ width: 170 }}
              options={props.profiles.map((p) => ({ value: p.id, label: p.name }))}
            />
            {props.profiles.length > 1 && (
              <Button size="small" danger icon={<DeleteOutlined />} onClick={() => props.onDeleteProfile(props.activeProfile.id)}>
                {t('apiClient.deleteProfile')}
              </Button>
            )}
          </Space>
          <Space.Compact size="small">
            <Input
              placeholder={t('apiClient.newProfilePlaceholder')}
              value={newProfileName}
              onChange={(e) => setNewProfileName(e.target.value)}
              onPressEnter={() => { props.onCreateProfile(newProfileName); setNewProfileName('') }}
            />
            <Button type="primary" onClick={() => { props.onCreateProfile(newProfileName); setNewProfileName('') }}>
              {t('apiClient.create')}
            </Button>
          </Space.Compact>
        </div>

        <Paragraph type="secondary" style={{ margin: 0 }}>
          Use <Text code>{'{{variableName}}'}</Text> or dynamic <Text code>{'{{$uuid}}'}</Text>, <Text code>{'{{$timestamp}}'}</Text>, <Text code>{'{{$isoDate}}'}</Text>, <Text code>{'{{$randomInt}}'}</Text>.
        </Paragraph>

        <Table<ApiEnvVar>
          rowKey="id"
          dataSource={vars}
          pagination={false}
          size="small"
          scroll={{ x: true }}
          columns={[
            {
              title: t('apiClient.varOnCol'),
              dataIndex: 'enabled',
              width: 56,
              render: (enabled: boolean, row) => (
                <Checkbox checked={enabled} onChange={(e) => handleUpdateVar(row.id, { enabled: e.target.checked })} />
              ),
            },
            {
              title: t('apiClient.varKeyCol'),
              dataIndex: 'key',
              render: (val: string, row) => (
                <Input size="small" value={val} placeholder="baseUrl" onChange={(e) => handleUpdateVar(row.id, { key: e.target.value })} />
              ),
            },
            {
              title: t('apiClient.varValueCol'),
              dataIndex: 'value',
              render: (val: string, row) => (
                <Input size="small" value={val} placeholder="https://api.example.com" onChange={(e) => handleUpdateVar(row.id, { value: e.target.value })} />
              ),
            },
            {
              title: t('apiClient.varActionCol'),
              width: 72,
              render: (_val, row) => (
                <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => props.onChangeVariables(vars.filter((v) => v.id !== row.id))} />
              ),
            },
          ]}
        />
      </Space>
    </Card>
  )
}
