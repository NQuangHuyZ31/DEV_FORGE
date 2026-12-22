import React, { useEffect, useState } from 'react'
import { Col, Form, Input, Modal, Row, Select, message } from 'antd'
import { useTranslation } from 'react-i18next'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { DEPLOY_FRAMEWORK_PRESETS } from '../configs/deployFrameworks'
import { deployApi } from '../services/deployApi'
import type { DeployProjectSettings, DeployProvider, UpdateDeploySettingsPayload } from '../types/deploy'

export interface EditProjectSettingsModalProps {
  open: boolean
  provider: DeployProvider
  projectId: string
  settings: DeployProjectSettings
  onClose: () => void
  onSaved: () => Promise<void>
}

export const EditProjectSettingsModal: React.FC<EditProjectSettingsModalProps> = ({
  open,
  provider,
  projectId,
  settings,
  onClose,
  onSaved,
}) => {
  const { t } = useTranslation()
  const [form] = Form.useForm<UpdateDeploySettingsPayload>()
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    form.setFieldsValue({
      framework: settings.framework ?? '',
      build_command: settings.build_command ?? '',
      install_command: settings.install_command ?? '',
      output_directory: settings.output_directory ?? '',
      root_directory: settings.root_directory ?? '',
    })
  }, [open, settings, form])

  const handleFrameworkChange = (value: string) => {
    const preset = DEPLOY_FRAMEWORK_PRESETS.find((p) => p.value === value)
    if (preset) {
      form.setFieldsValue({ build_command: preset.buildCommand, output_directory: preset.outputDirectory })
    }
  }

  const handleSubmit = async (values: UpdateDeploySettingsPayload) => {
    setSaving(true)
    try {
      await deployApi.updateProjectSettings({
        provider,
        project_id: projectId,
        framework: values.framework || null,
        build_command: values.build_command || null,
        install_command: values.install_command || null,
        output_directory: values.output_directory || null,
        root_directory: values.root_directory || null,
      })
      message.success(t('deployHub.editSettings.successToast'))
      onClose()
      await onSaved()
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('deployHub.editSettings.errorToast')))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      title={t('deployHub.editSettings.modalTitle')}
      okText={t('common.save')}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={() => form.submit()}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" onFinish={(v) => void handleSubmit(v)}>
        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item name="framework" label={t('deployHub.settingFramework')}>
              <Select
                options={DEPLOY_FRAMEWORK_PRESETS.map((p) => ({ value: p.value, label: p.label }))}
                onChange={handleFrameworkChange}
              />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="root_directory" label={t('deployHub.settingRootDir')}>
              <Input placeholder="frontend (optional)" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="build_command" label={t('deployHub.settingBuildCmd')}>
              <Input placeholder="npm run build" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="output_directory" label={t('deployHub.settingOutputDir')}>
              <Input placeholder="dist / build / .next" />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item name="install_command" label={t('deployHub.settingInstallCmd')}>
              <Input placeholder="npm install (optional)" />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  )
}
