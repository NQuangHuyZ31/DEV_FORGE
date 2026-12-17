import React from 'react'
import { Button, Divider, Form, Input, Tabs } from 'antd'
import { GoogleOutlined, LockOutlined, MailOutlined, UserOutlined } from '@ant-design/icons'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { authApi } from '@/core/services/auth/authApi'

interface AuthFormsProps {
  submitting: boolean
  onLogin: (values: { email: string; password: string }) => Promise<void>
  onRegister: (values: { name: string; email: string; password: string; confirm: string }) => Promise<void>
}

export const AuthForms: React.FC<AuthFormsProps> = ({ submitting, onLogin, onRegister }) => {
  const { t } = useTranslation()
  return (
  <div>
    <Tabs
      className="mt-3"
      items={[
        {
          key: 'login',
          label: t('auth.signIn'),
          children: (
            <Form layout="vertical" onFinish={onLogin} requiredMark={false}>
              <Form.Item name="email" label={t('auth.email')} rules={[{ required: true, type: 'email' }]}>
                <Input size="large" prefix={<MailOutlined />} placeholder="you@example.com" />
              </Form.Item>
              <Form.Item name="password" label={t('auth.password')} rules={[{ required: true }]}>
                <Input.Password size="large" prefix={<LockOutlined />} placeholder={t('auth.passwordPlaceholder')} />
              </Form.Item>
              <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.99 }}>
                <Button
                  type="primary"
                  size="large"
                  htmlType="submit"
                  block
                  loading={submitting}
                  className="mt-1 !h-11 !font-semibold !border-0 !bg-gradient-to-r !from-[#1677ff] !to-[#5b46f6] shadow-md shadow-blue-500/25"
                >
                  {t('auth.signIn')}
                </Button>
              </motion.div>
            </Form>
          ),
        },
        {
          key: 'register',
          label: t('auth.createAccount'),
          children: (
            <Form layout="vertical" onFinish={onRegister} requiredMark={false}>
              <Form.Item name="name" label={t('auth.fullName')} rules={[{ required: true }]}>
                <Input size="large" prefix={<UserOutlined />} placeholder="Nguyen Van A" />
              </Form.Item>
              <Form.Item name="email" label={t('auth.email')} rules={[{ required: true, type: 'email' }]}>
                <Input size="large" prefix={<MailOutlined />} placeholder="you@example.com" />
              </Form.Item>
              <Form.Item name="password" label={t('auth.password')} rules={[{ required: true, min: 8 }]}>
                <Input.Password size="large" prefix={<LockOutlined />} placeholder={t('auth.passwordMinPlaceholder')} />
              </Form.Item>
              <Form.Item
                name="confirm"
                label={t('auth.confirmPassword')}
                dependencies={['password']}
                rules={[
                  { required: true },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      return !value || getFieldValue('password') === value
                        ? Promise.resolve()
                        : Promise.reject(new Error(t('auth.passwordsMismatch')))
                    },
                  }),
                ]}
              >
                <Input.Password size="large" prefix={<LockOutlined />} placeholder={t('auth.confirmPlaceholder')} />
              </Form.Item>
              <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.99 }}>
                <Button
                  type="primary"
                  size="large"
                  htmlType="submit"
                  block
                  loading={submitting}
                  className="mt-1 !h-11 !font-semibold !border-0 !bg-gradient-to-r !from-[#1677ff] !to-[#5b46f6] shadow-md shadow-blue-500/25"
                >
                  {t('auth.createAccount')}
                </Button>
              </motion.div>
            </Form>
          ),
        },
      ]}
    />

    <Divider plain className="!my-4 text-xs">
      {t('auth.or')}
    </Divider>

    <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.99 }}>
      <Button
        size="large"
        icon={<GoogleOutlined />}
        block
        className="!h-11 !font-medium"
        onClick={() => {
          window.location.href = authApi.getGoogleLoginUrl()
        }}
      >
        {t('auth.continueGoogle')}
      </Button>
    </motion.div>
  </div>
  )
}
