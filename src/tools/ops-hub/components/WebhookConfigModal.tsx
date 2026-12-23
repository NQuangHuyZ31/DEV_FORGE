import React, { useState } from 'react'
import { Checkbox, Modal, Space, Switch, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { WEBHOOK_EVENT_DEFS, type AlertWebhookItem, type WebhookEventCategory } from '../types/ops'

const { Text } = Typography

export interface WebhookConfigModalProps {
  webhook: AlertWebhookItem | null
  saving: boolean
  onCancel: () => void
  onSave: (id: number, notifyOnDown: boolean, events: WebhookEventCategory[]) => void
}

export const WebhookConfigModal: React.FC<WebhookConfigModalProps> = ({ webhook, saving, onCancel, onSave }) => {
  const { t } = useTranslation()
  const [enabled, setEnabled] = useState(webhook?.notify_on_down ?? true)
  const [events, setEvents] = useState<WebhookEventCategory[]>(webhook?.events ?? ['uptime', 'ssl', 'deploy', 'sentry'])

  return (
    <Modal
      open={Boolean(webhook)}
      title={webhook ? `${t('opsHub.configTitle')}: ${webhook.name}` : ''}
      confirmLoading={saving}
      onCancel={onCancel}
      onOk={() => webhook && onSave(webhook.id, enabled, events)}
    >
      <Space orientation="vertical" size="middle" className="w-full pt-2">
        <Space size="small">
          <Switch checked={enabled} onChange={setEnabled} />
          <Text>{t('opsHub.notifyOnDownLabel')}</Text>
        </Space>
        <div>
          <Text strong className="text-xs block mb-2">{t('opsHub.eventsSelectLabel')}</Text>
          <Checkbox.Group
            className="flex flex-col gap-2"
            value={events}
            onChange={(vals) => setEvents(vals as WebhookEventCategory[])}
            options={WEBHOOK_EVENT_DEFS.map((d) => ({ value: d.value, label: t(d.labelKey) }))}
          />
        </div>
      </Space>
    </Modal>
  )
}
