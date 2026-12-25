import React, { useState } from 'react'
import { Button, Card, Input, Popconfirm, Select, Space, Tag, Tooltip, message } from 'antd'
import { CopyOutlined, DeleteOutlined, PlusOutlined, SettingOutlined, SyncOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { copyToClipboard } from '@/core/utils/clipboard'
import type { WebhookEndpointItem } from '../types/webhook'

export interface EndpointBarProps {
  endpoints: WebhookEndpointItem[]
  selected: WebhookEndpointItem | null
  loading: boolean
  onSelect: (id: number) => void
  onCreate: (name: string) => Promise<void>
  onRotate: (id: number) => Promise<void>
  onDelete: (id: number) => Promise<void>
  onTestPing: (url: string) => Promise<void>
  onOpenMock: () => void
}

export const EndpointBar: React.FC<EndpointBarProps> = ({
  endpoints,
  selected,
  loading,
  onSelect,
  onCreate,
  onRotate,
  onDelete,
  onTestPing,
  onOpenMock,
}) => {
  const { t } = useTranslation()
  const [newName, setNewName] = useState('')
  const [creating, setCreating] = useState(false)
  const [pinging, setPinging] = useState(false)

  const handleCreate = async () => {
    const clean = newName.trim()
    if (!clean) return
    setCreating(true)
    try {
      await onCreate(clean)
      setNewName('')
    } finally {
      setCreating(false)
    }
  }

  const handleCopy = async () => {
    if (!selected?.url) return
    const res = await copyToClipboard(selected.url)
    if (res.success) message.success(t('webhookStudio.urlCopied'))
    else message.error(t('webhookStudio.actionError'))
  }

  const handlePing = async () => {
    if (!selected?.url) return
    setPinging(true)
    try {
      await onTestPing(selected.url)
    } finally {
      setPinging(false)
    }
  }

  return (
    <Card size="small">
      <Space orientation="vertical" size="small" className="w-full">
        <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2 items-center flex-1 min-w-0">
            <Select
              loading={loading}
              className="w-full sm:w-56"
              value={selected?.id}
              placeholder={t('webhookStudio.selectEndpoint')}
              onChange={onSelect}
              options={endpoints.map((e) => ({ value: e.id, label: `${e.name} (${e.requests_count})` }))}
            />
            {selected && (
              <Tag color={selected.is_active ? 'green' : 'default'} className="!m-0">
                {selected.is_active ? `HTTP ${selected.response_status}` : t('webhookStudio.inactive')}
              </Tag>
            )}
          </div>
          <Space.Compact size="small" className="w-full sm:w-auto">
            <Input
              className="flex-1 sm:w-44"
              placeholder={t('webhookStudio.newEndpointPlaceholder')}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onPressEnter={() => void handleCreate()}
            />
            <Button type="primary" icon={<PlusOutlined />} loading={creating} onClick={() => void handleCreate()}>
              {t('common.add')}
            </Button>
          </Space.Compact>
        </div>

        {selected && (
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <Input size="small" readOnly value={selected.url} className="w-full sm:flex-1 font-mono text-xs" />
            <Space wrap size="small">
              <Button size="small" icon={<CopyOutlined />} onClick={() => void handleCopy()}>{t('common.copy')}</Button>
              <Button size="small" icon={<ThunderboltOutlined />} loading={pinging} onClick={() => void handlePing()}>{t('webhookStudio.sendTestBtn')}</Button>
              <Button size="small" icon={<SettingOutlined />} onClick={onOpenMock}>{t('webhookStudio.mockBtn')}</Button>
              <Tooltip title={t('webhookStudio.rotateTip')}>
                <Popconfirm title={t('webhookStudio.rotateConfirm')} onConfirm={() => void onRotate(selected.id)} okText={t('common.confirm')} cancelText={t('common.cancel')}>
                  <Button size="small" icon={<SyncOutlined />} />
                </Popconfirm>
              </Tooltip>
              <Popconfirm title={t('webhookStudio.deleteConfirm')} onConfirm={() => void onDelete(selected.id)} okText={t('common.confirm')} cancelText={t('common.cancel')}>
                <Button size="small" danger icon={<DeleteOutlined />} />
              </Popconfirm>
            </Space>
          </div>
        )}
      </Space>
    </Card>
  )
}
