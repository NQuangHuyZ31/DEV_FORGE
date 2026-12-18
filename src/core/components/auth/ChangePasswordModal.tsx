import React, { useState } from 'react'
import { Alert, Form, Input, Modal, message } from 'antd'
import { KeyOutlined } from '@ant-design/icons'
import { isAxiosError } from 'axios'
import { useTranslation } from 'react-i18next'
import { authApi } from '@/core/services/auth/authApi'
import { useAuth } from '@/core/hooks/useAuth'

export interface ChangePasswordModalProps {
  open: boolean
  onClose: () => void
}

interface ChangePasswordValues {
  current_password?: string
  password: string
  password_confirmation: string
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ open, onClose }) => {
  const { t } = useTranslation()
  const { user, refreshUser } = useAuth()
  const [form] = Form.useForm<ChangePasswordValues>()
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const requiresCurrent = user?.has_password !== false

  const handleClose = () => {
    form.resetFields()
    setErrorMsg(null)
    onClose()
  }

  const handleFinish = async (values: ChangePasswordValues) => {
    setSubmitting(true)
    setErrorMsg(null)
    try {
      await authApi.changePassword({
        ...(requiresCurrent ? { current_password: values.current_password } : {}),
        password: values.password,
        password_confirmation: values.password_confirmation,
      })
      await refreshUser()
      message.success(t('auth.changePasswordSuccess'))
      handleClose()
    } catch (err) {
      const apiMsg = isAxiosError<{ message?: string }>(err) ? err.response?.data?.message : undefined
      setErrorMsg(apiMsg || t('auth.changePasswordError'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      onOk={() => form.submit()}
      confirmLoading={submitting}
      okText={t('common.save')}
      cancelText={t('common.cancel')}
      title={
        <span>
          <KeyOutlined className="mr-2" />
          {requiresCurrent ? t('auth.changePassword') : t('auth.setPassword')}
        </span>
      }
      destroyOnHidden
    >
      {!requiresCurrent && (
        <Alert type="info" showIcon className="mb-4" title={t('auth.setPasswordHint')} />
      )}
      {errorMsg && <Alert type="error" showIcon className="mb-4" title={errorMsg} />}

      <Form form={form} layout="vertical" onFinish={(vals) => void handleFinish(vals)}>
        {requiresCurrent && (
          <Form.Item
            name="current_password"
            label={t('auth.currentPassword')}
            rules={[{ required: true, message: t('auth.currentPasswordRequired') }]}
          >
            <Input.Password autoComplete="current-password" />
          </Form.Item>
        )}

        <Form.Item
          name="password"
          label={t('auth.newPassword')}
          rules={[
            { required: true, message: t('auth.newPasswordRequired') },
            { min: 8, message: t('auth.passwordMinLength') },
          ]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>

        <Form.Item
          name="password_confirmation"
          label={t('auth.confirmNewPassword')}
          dependencies={['password']}
          rules={[
            { required: true, message: t('auth.confirmPasswordRequired') },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('password') === value) {
                  return Promise.resolve()
                }
                return Promise.reject(new Error(t('auth.passwordMismatch')))
              },
            }),
          ]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
      </Form>
    </Modal>
  )
}
