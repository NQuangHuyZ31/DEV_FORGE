import React, { useState } from 'react'
import { Input, InputNumber, Modal, Select, Space, Switch, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { CodeEditor } from '@/core/components/common/CodeEditor'
import { MOCK_CONTENT_TYPES, MOCK_STATUS_OPTIONS } from '../configs/webhookConfig'
import type { MockResponsePayload, WebhookEndpointItem } from '../types/webhook'
import { KeyValueRows } from './KeyValueRows'
import { recordToRows, rowsToRecord } from '../utils/headerRows'

const { Text } = Typography

export interface MockResponseModalProps {
  open: boolean
  endpoint: WebhookEndpointItem | null
  saving: boolean
  onCancel: () => void
  onSave: (payload: MockResponsePayload) => Promise<void>
}

export const MockResponseModal: React.FC<MockResponseModalProps> = ({ open, endpoint, saving, onCancel, onSave }) => {
  const { t } = useTranslation()
  const [name, setName] = useState(endpoint?.name ?? '')
  const [status, setStatus] = useState(endpoint?.response_status ?? 200)
  const [contentType, setContentType] = useState(endpoint?.response_content_type ?? 'application/json')
  const [body, setBody] = useState(endpoint?.response_body ?? '')
  const [delayMs, setDelayMs] = useState(endpoint?.response_delay_ms ?? 0)
  const [headerRows, setHeaderRows] = useState(() => recordToRows(endpoint?.response_headers ?? {}))
  const [isActive, setIsActive] = useState(endpoint?.is_active ?? true)

  const handleOk = () => {
    if (!endpoint) return
    void onSave({
      endpoint_id: endpoint.id,
      name: name.trim() || endpoint.name,
      response_status: status,
      response_content_type: contentType,
      response_body: body,
      response_headers: rowsToRecord(headerRows),
      response_delay_ms: delayMs,
      is_active: isActive,
    })
  }

  return (
    <Modal
      open={open}
      title={t('webhookStudio.mockModalTitle')}
      onCancel={onCancel}
      onOk={handleOk}
      confirmLoading={saving}
      okText={t('common.save')}
      cancelText={t('common.cancel')}
      width={600}
    >
      <Space orientation="vertical" size="small" className="w-full">
        <div>
          <Text type="secondary" className="text-xs block mb-1">{t('webhookStudio.endpointName')}</Text>
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <Text type="secondary" className="text-xs block mb-1">{t('webhookStudio.mockStatus')}</Text>
            <Select className="w-full" value={status} onChange={setStatus} options={MOCK_STATUS_OPTIONS} />
          </div>
          <div>
            <Text type="secondary" className="text-xs block mb-1">{t('webhookStudio.mockContentType')}</Text>
            <Select className="w-full" value={contentType} onChange={setContentType} options={MOCK_CONTENT_TYPES} />
          </div>
          <div>
            <Text type="secondary" className="text-xs block mb-1">{t('webhookStudio.mockDelay')}</Text>
            <InputNumber className="w-full" min={0} max={5000} step={100} value={delayMs} onChange={(v) => setDelayMs(v ?? 0)} />
          </div>
        </div>
        <div>
          <Text type="secondary" className="text-xs block mb-1">{t('webhookStudio.mockHeaders')}</Text>
          <KeyValueRows rows={headerRows} onChange={setHeaderRows} addLabel={t('webhookStudio.addHeaderBtn')} />
        </div>
        <div>
          <Text type="secondary" className="text-xs block mb-1">{t('webhookStudio.mockBody')}</Text>
          <CodeEditor value={body} onChange={setBody} language={contentType.includes('json') ? 'json' : 'text'} height="140px" />
        </div>
        <Space size="small">
          <Switch size="small" checked={isActive} onChange={setIsActive} />
          <Text className="text-xs">{t('webhookStudio.endpointActive')}</Text>
        </Space>
      </Space>
    </Modal>
  )
}
