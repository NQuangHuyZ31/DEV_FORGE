import React, { useState } from 'react'
import { Button, Card, Empty, List, Popconfirm, Space, Tag, Typography, message } from 'antd'
import { CheckCircleOutlined, DeleteOutlined, EditOutlined, PlusOutlined, StarFilled, StarOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { useAppDispatch, useAppSelector } from '@/core/store/hooks'
import { aiApi } from '../services/aiApi'
import { selectAiHub } from '../store/aiSlice'
import { deleteAiConnectionThunk, saveAiConnectionThunk, setDefaultAiThunk } from '../store/aiThunks'
import type { AiConnectionItem, SaveAiConnectionPayload } from '../types/ai'
import { AiConnectionModal } from './AiConnectionModal'

const { Text } = Typography

export const AiSettingsPanel: React.FC = () => {
  const { t } = useTranslation()
  const dispatch = useAppDispatch()
  const { providers, connections, loading } = useAppSelector(selectAiHub)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<AiConnectionItem | null>(null)
  const [saving, setSaving] = useState(false)
  const [testingId, setTestingId] = useState<number | null>(null)

  const handleSave = async (payload: SaveAiConnectionPayload) => {
    setSaving(true)
    try {
      await dispatch(saveAiConnectionThunk(payload)).unwrap()
      setModalOpen(false)
      setEditing(null)
      message.success(t('aiHub.saved'))
    } catch (err) {
      message.error(typeof err === 'string' ? err : t('aiHub.actionError'))
    } finally { setSaving(false) }
  }

  const handleTest = async (id: number) => {
    setTestingId(id)
    try {
      const res = await aiApi.testConnection(id)
      message.success(t('aiHub.testOk', { model: res.model, ms: res.latency_ms }))
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('aiHub.actionError')))
    } finally { setTestingId(null) }
  }

  return (
    <Space orientation="vertical" size="middle" className="w-full">
      <Card
        size="small"
        title={t('aiHub.settingsTitle', { count: connections.length })}
        extra={
          <Button size="small" type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setModalOpen(true) }}>
            {t('aiHub.addBtn')}
          </Button>
        }
      >
        {connections.length === 0 && !loading ? <Empty description={t('aiHub.noConnections')} /> : (
          <List
            loading={loading}
            dataSource={connections}
            renderItem={(c) => (
              <List.Item>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full gap-2">
                  <div className="min-w-0">
                    <Space size={6} wrap>
                      <Text strong>{c.label}</Text>
                      <Tag color="purple" className="!m-0">{c.provider}</Tag>
                      <Tag color="blue" className="!m-0 font-mono text-xs">{c.model}</Tag>
                      {c.is_default && <Tag color="green" icon={<CheckCircleOutlined />} className="!m-0">{t('aiHub.defaultBadge')}</Tag>}
                      {!c.is_active && <Tag className="!m-0">{t('aiHub.inactiveBadge')}</Tag>}
                    </Space>
                    <Text type="secondary" className="block text-xs font-mono mt-1">{c.masked_key}{c.base_url ? ` · ${c.base_url}` : ''}</Text>
                  </div>
                  <Space size={6} wrap>
                    <Button size="small" icon={<ThunderboltOutlined />} loading={testingId === c.id} onClick={() => void handleTest(c.id)}>
                      {t('aiHub.testBtn')}
                    </Button>
                    {!c.is_default && (
                      <Button size="small" icon={<StarOutlined />} onClick={() => void dispatch(setDefaultAiThunk(c.id)).unwrap().then(() => message.success(t('aiHub.defaultUpdated')))}>
                        {t('aiHub.setDefaultBtn')}
                      </Button>
                    )}
                    {c.is_default && <Button size="small" type="text" icon={<StarFilled className="text-yellow-500" />} disabled />}
                    <Button size="small" icon={<EditOutlined />} onClick={() => { setEditing(c); setModalOpen(true) }} />
                    <Popconfirm title={t('aiHub.deleteConfirm')} onConfirm={() => void dispatch(deleteAiConnectionThunk(c.id))} okText={t('common.confirm')} cancelText={t('common.cancel')}>
                      <Button size="small" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                  </Space>
                </div>
              </List.Item>
            )}
          />
        )}
      </Card>

      <AiConnectionModal
        key={`${editing?.id ?? 'new'}-${modalOpen}`}
        open={modalOpen}
        editing={editing}
        providers={providers}
        saving={saving}
        onCancel={() => { setModalOpen(false); setEditing(null) }}
        onSave={handleSave}
      />
    </Space>
  )
}
