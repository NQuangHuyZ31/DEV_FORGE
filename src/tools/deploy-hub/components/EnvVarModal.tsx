import React, { useEffect, useState } from 'react'
import { Checkbox, Form, Input, Modal, message } from 'antd'
import { useTranslation } from 'react-i18next'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { deployApi } from '../services/deployApi'
import type { DeployEnvVar, DeployProvider } from '../types/deploy'

export interface EnvVarModalProps {
  open: boolean
  provider: DeployProvider
  projectId: string
  editingEnv: DeployEnvVar | null
  onClose: () => void
  onSaved: () => Promise<void>
}

interface EnvFormValues {
  key: string
  value: string
  targets: string[]
}

const TARGET_OPTIONS = [
  { label: 'Production', value: 'production' },
  { label: 'Preview', value: 'preview' },
  { label: 'Development', value: 'development' },
]

export const EnvVarModal: React.FC<EnvVarModalProps> = ({
  open,
  provider,
  projectId,
  editingEnv,
  onClose,
  onSaved,
}) => {
  const { t } = useTranslation()
  const [form] = Form.useForm<EnvFormValues>()
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    form.setFieldsValue({
      key: editingEnv?.key ?? '',
      value: editingEnv && !editingEnv.masked ? (editingEnv.value ?? '') : '',
      targets: editingEnv?.targets?.length ? editingEnv.targets : ['production', 'preview'],
    })
  }, [open, editingEnv, form])

  const handleFinish = async (values: EnvFormValues) => {
    setSaving(true)
    try {
      await deployApi.saveEnvVar({
        provider,
        project_id: projectId,
        env_id: editingEnv?.id,
        key: values.key.trim(),
        value: values.value,
        targets: values.targets,
      })
      message.success(t('deployHub.envCrud.saveSuccess'))
      form.resetFields()
      onClose()
      await onSaved()
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('deployHub.envCrud.saveError')))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      title={editingEnv ? t('deployHub.envCrud.editTitle') : t('deployHub.envCrud.addTitle')}
      okText={t('common.save')}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={() => form.submit()}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" onFinish={(v) => void handleFinish(v)}>
        <Form.Item
          name="key"
          label="Key"
          rules={[{ required: true, pattern: /^[A-Za-z_][A-Za-z0-9_]*$/, message: t('deployHub.deployRepo.envKeyInvalid') }]}
        >
          <Input placeholder="VITE_API_URL" disabled={Boolean(editingEnv)} />
        </Form.Item>
        <Form.Item
          name="value"
          label="Value"
          rules={[{ required: true }]}
          extra={editingEnv?.masked ? t('deployHub.envCrud.maskedEditHint') : undefined}
        >
          <Input.Password name="deploy-env-value" autoComplete="new-password" data-lpignore="true" placeholder="Enter value..." />
        </Form.Item>
        <Form.Item name="targets" label={t('deployHub.colTarget')} rules={[{ required: true, message: t('deployHub.envCrud.targetRequired') }]}>
          <Checkbox.Group options={TARGET_OPTIONS} />
        </Form.Item>
      </Form>
    </Modal>
  )
}
