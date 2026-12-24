import React, { useState } from 'react'
import { DatePicker, Form, Input, Modal, Switch, message } from 'antd'
import { ToolOutlined } from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import { useTranslation } from 'react-i18next'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import type { MaintenanceSettings } from '@/core/types/maintenance'

interface MaintenanceControlModalProps {
  open: boolean
  settings: MaintenanceSettings
  saving: boolean
  onClose: () => void
  onSave: (next: MaintenanceSettings) => Promise<MaintenanceSettings>
}

export const MaintenanceControlModal: React.FC<MaintenanceControlModalProps> = ({
  open,
  settings,
  saving,
  onClose,
  onSave,
}) => {
  const { t } = useTranslation()
  const [enabled, setEnabled] = useState(settings.enabled)
  const [title, setTitle] = useState(settings.title ?? '')
  const [body, setBody] = useState(settings.message ?? '')
  const [eta, setEta] = useState<Dayjs | null>(settings.estimated_end_at ? dayjs(settings.estimated_end_at) : null)
  const [allowAdmin, setAllowAdmin] = useState(settings.allow_admin_bypass)

  const handleSubmit = async () => {
    try {
      await onSave({
        enabled,
        title: title.trim() || null,
        message: body.trim() || null,
        estimated_end_at: eta ? eta.toISOString() : null,
        allow_admin_bypass: allowAdmin,
      })
      message.success(t('maintenance.saveSuccess'))
      onClose()
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('maintenance.saveError')))
    }
  }

  return (
    <Modal
      open={open}
      onCancel={onClose}
      onOk={() => void handleSubmit()}
      confirmLoading={saving}
      okText={t('common.save')}
      cancelText={t('common.cancel')}
      title={
        <span>
          <ToolOutlined style={{ marginRight: 8 }} />
          {t('maintenance.modalTitle')}
        </span>
      }
      destroyOnHidden
    >
      <Form layout="vertical" style={{ marginTop: 12 }}>
        <Form.Item label={t('maintenance.enableLabel')}>
          <Switch checked={enabled} onChange={setEnabled} />
        </Form.Item>
        <Form.Item label={t('maintenance.titleLabel')}>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('maintenance.defaultTitle')} maxLength={160} />
        </Form.Item>
        <Form.Item label={t('maintenance.messageLabel')}>
          <Input.TextArea value={body} onChange={(e) => setBody(e.target.value)} placeholder={t('maintenance.defaultMessage')} rows={3} maxLength={2000} />
        </Form.Item>
        <Form.Item label={t('maintenance.etaLabel')}>
          <DatePicker showTime value={eta} onChange={setEta} style={{ width: '100%' }} allowClear />
        </Form.Item>
        <Form.Item label={t('maintenance.allowAdminLabel')} style={{ marginBottom: 0 }}>
          <Switch checked={allowAdmin} onChange={setAllowAdmin} />
        </Form.Item>
      </Form>
    </Modal>
  )
}
