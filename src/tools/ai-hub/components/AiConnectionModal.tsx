import React, { useState } from 'react'
import { AutoComplete, Button, Input, Modal, Select, Space, Switch, Typography, message } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { aiApi } from '../services/aiApi'
import type { AiConnectionItem, AiProviderCatalogItem, AiProviderKey, SaveAiConnectionPayload } from '../types/ai'

const { Text } = Typography

export interface AiConnectionModalProps {
  open: boolean
  editing: AiConnectionItem | null
  providers: AiProviderCatalogItem[]
  saving: boolean
  onCancel: () => void
  onSave: (payload: SaveAiConnectionPayload) => Promise<void>
}

export const AiConnectionModal: React.FC<AiConnectionModalProps> = ({ open, editing, providers, saving, onCancel, onSave }) => {
  const { t } = useTranslation()
  const [provider, setProvider] = useState<AiProviderKey>(editing?.provider ?? 'gemini')
  const [label, setLabel] = useState(editing?.label ?? 'Google Gemini')
  const [model, setModel] = useState(editing?.model ?? 'gemini-3.5-flash-lite')
  const [apiKey, setApiKey] = useState('')
  const [baseUrl, setBaseUrl] = useState(editing?.base_url ?? '')
  const [isDefault, setIsDefault] = useState(editing?.is_default ?? true)
  const [isActive, setIsActive] = useState(editing?.is_active ?? true)
  const [liveModels, setLiveModels] = useState<string[] | null>(null)
  const [fetchingModels, setFetchingModels] = useState(false)

  const currentMeta = providers.find((p) => p.provider === provider)
  const modelOptions = liveModels ?? currentMeta?.models ?? []

  const handleProviderChange = (next: AiProviderKey) => {
    setProvider(next)
    setLiveModels(null)
    const meta = providers.find((p) => p.provider === next)
    if (meta && !editing) {
      setLabel(meta.label)
      setModel(meta.default_model)
    }
  }

  const handleFetchModels = async () => {
    if (!apiKey.trim() && !editing?.id) {
      message.warning(t('aiHub.apiKeyRequiredForModels'))
      return
    }
    setFetchingModels(true)
    try {
      const list = await aiApi.fetchModels(provider, apiKey.trim() || undefined, editing?.id, baseUrl.trim() || undefined)
      setLiveModels(list)
      if (list.length > 0 && !list.includes(model)) setModel(list[0])
      message.success(t('aiHub.modelsLoaded', { count: list.length }))
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('aiHub.actionError')))
    } finally { setFetchingModels(false) }
  }

  const handleOk = () => {
    void onSave({
      id: editing?.id,
      provider,
      label: label.trim() || (currentMeta?.label ?? provider),
      api_key: apiKey.trim() || undefined,
      base_url: baseUrl.trim() || null,
      model: model.trim() || (currentMeta?.default_model ?? ''),
      is_default: isDefault,
      is_active: isActive,
    })
  }

  return (
    <Modal
      open={open} title={editing ? t('aiHub.editModalTitle') : t('aiHub.addModalTitle')}
      onCancel={onCancel} onOk={handleOk} confirmLoading={saving}
      okText={t('common.save')} cancelText={t('common.cancel')} width={540}
    >
      <Space orientation="vertical" size="small" className="w-full">
        <div>
          <Text type="secondary" className="text-xs block mb-1">{t('aiHub.providerLabel')}</Text>
          <Select className="w-full" value={provider} disabled={Boolean(editing)} onChange={handleProviderChange} options={providers.map((p) => ({ value: p.provider, label: p.label }))} />
        </div>
        <div>
          <Text type="secondary" className="text-xs block mb-1">{t('aiHub.nameLabel')}</Text>
          <Input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={120} />
        </div>
        <div>
          <Text type="secondary" className="text-xs block mb-1">{t('aiHub.apiKeyLabel')}</Text>
          <Input.Password
            name="ai-provider-api-key" autoComplete="new-password" data-lpignore="true"
            placeholder={editing ? t('aiHub.keepExistingKey') : 'AIza... / sk-...'}
            value={apiKey} onChange={(e) => setApiKey(e.target.value)}
          />
        </div>
        {(currentMeta?.requires_base_url || provider === 'custom') && (
          <div>
            <Text type="secondary" className="text-xs block mb-1">{t('aiHub.baseUrlLabel')}</Text>
            <Input placeholder="https://api.deepseek.com/v1" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} />
          </div>
        )}
        <div>
          <Text type="secondary" className="text-xs block mb-1">{t('aiHub.modelLabel')}</Text>
          <Space.Compact className="w-full">
            <AutoComplete className="w-full" value={model} onChange={setModel} options={modelOptions.map((m) => ({ value: m }))} placeholder="gemini-3.5-flash-lite" />
            <Button icon={<ReloadOutlined />} loading={fetchingModels} onClick={() => void handleFetchModels()}>{t('aiHub.fetchModelsBtn')}</Button>
          </Space.Compact>
        </div>
        <div className="flex flex-wrap gap-4 pt-1">
          <Space size={6}><Switch size="small" checked={isDefault} onChange={setIsDefault} /><Text className="text-xs">{t('aiHub.setDefaultLabel')}</Text></Space>
          <Space size={6}><Switch size="small" checked={isActive} onChange={setIsActive} /><Text className="text-xs">{t('aiHub.activeLabel')}</Text></Space>
        </div>
      </Space>
    </Modal>
  )
}
