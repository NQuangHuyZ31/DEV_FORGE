import React, { useEffect } from 'react'
import { Button, Card, DatePicker, Form, Input, Switch, message } from 'antd'
import { SaveOutlined, ToolOutlined } from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import { useTranslation } from 'react-i18next'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import type { MaintenanceSettings } from '@/core/types/maintenance'

interface Props {
  settings: MaintenanceSettings
  saving: boolean
  onSave: (next: MaintenanceSettings) => Promise<MaintenanceSettings>
}

interface MaintenanceFormValues {
  enabled: boolean
  title?: string
  message?: string
  eta?: Dayjs | null
  allow_admin_bypass: boolean
}

export const AdminMaintenanceCard: React.FC<Props> = ({ settings, saving, onSave }) => {
  const { t } = useTranslation()
  const [form] = Form.useForm<MaintenanceFormValues>()

  useEffect(() => {
    form.setFieldsValue({
      enabled: settings.enabled,
      title: settings.title ?? '',
      message: settings.message ?? '',
      eta: settings.estimated_end_at ? dayjs(settings.estimated_end_at) : null,
      allow_admin_bypass: settings.allow_admin_bypass,
    })
  }, [settings, form])

  const handleFinish = async (vals: MaintenanceFormValues) => {
    try {
      await onSave({
        enabled: vals.enabled,
        title: vals.title?.trim() || null,
        message: vals.message?.trim() || null,
        estimated_end_at: vals.eta ? vals.eta.toISOString() : null,
        allow_admin_bypass: vals.allow_admin_bypass,
      })
      void message.success(t('maintenance.saveSuccess'))
    } catch (err) {
      void message.error(extractApiErrorMessage(err, t('maintenance.saveError')))
    }
  }

  return (
    <Card
      size="small"
      title={
        <span>
          <ToolOutlined className="mr-2" />
          {t('maintenance.modalTitle')}
        </span>
      }
    >
      <Form form={form} layout="vertical" onFinish={(v) => void handleFinish(v)}>
        <Form.Item name="enabled" label={t('maintenance.enableLabel')} valuePropName="checked">
          <Switch />
        </Form.Item>
        <Form.Item name="title" label={t('maintenance.titleLabel')}>
          <Input placeholder={t('maintenance.defaultTitle')} maxLength={160} />
        </Form.Item>
        <Form.Item name="message" label={t('maintenance.messageLabel')}>
          <Input.TextArea placeholder={t('maintenance.defaultMessage')} rows={3} maxLength={2000} />
        </Form.Item>
        <Form.Item name="eta" label={t('maintenance.etaLabel')}>
          <DatePicker showTime style={{ width: '100%' }} allowClear />
        </Form.Item>
        <Form.Item name="allow_admin_bypass" label={t('maintenance.allowAdminLabel')} valuePropName="checked">
          <Switch />
        </Form.Item>
        <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={saving}>
          {t('common.save')}
        </Button>
      </Form>
    </Card>
  )
}
