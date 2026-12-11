import React from 'react'
import { Button, Divider, Form, Input, Tabs } from 'antd'
import { GoogleOutlined, LockOutlined, MailOutlined, UserOutlined } from '@ant-design/icons'
import { motion } from 'framer-motion'
import { authApi } from '@/core/services/auth/authApi'

interface AuthFormsProps {
  submitting: boolean
  onLogin: (values: { email: string; password: string }) => Promise<void>
  onRegister: (values: { name: string; email: string; password: string; confirm: string }) => Promise<void>
}

export const AuthForms: React.FC<AuthFormsProps> = ({ submitting, onLogin, onRegister }) => (
  <div>
    <Tabs
      className="mt-3"
      items={[
        {
          key: 'login',
          label: 'Sign In',
          children: (
            <Form layout="vertical" onFinish={onLogin} requiredMark={false}>
              <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
                <Input size="large" prefix={<MailOutlined />} placeholder="you@example.com" />
              </Form.Item>
              <Form.Item name="password" label="Password" rules={[{ required: true }]}>
                <Input.Password size="large" prefix={<LockOutlined />} placeholder="Password" />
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
                  Sign In
                </Button>
              </motion.div>
            </Form>
          ),
        },
        {
          key: 'register',
          label: 'Create Account',
          children: (
            <Form layout="vertical" onFinish={onRegister} requiredMark={false}>
              <Form.Item name="name" label="Full Name" rules={[{ required: true }]}>
                <Input size="large" prefix={<UserOutlined />} placeholder="Nguyen Van A" />
              </Form.Item>
              <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
                <Input size="large" prefix={<MailOutlined />} placeholder="you@example.com" />
              </Form.Item>
              <Form.Item name="password" label="Password" rules={[{ required: true, min: 8 }]}>
                <Input.Password size="large" prefix={<LockOutlined />} placeholder="At least 8 characters" />
              </Form.Item>
              <Form.Item
                name="confirm"
                label="Confirm Password"
                dependencies={['password']}
                rules={[
                  { required: true },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      return !value || getFieldValue('password') === value
                        ? Promise.resolve()
                        : Promise.reject(new Error('Passwords do not match'))
                    },
                  }),
                ]}
              >
                <Input.Password size="large" prefix={<LockOutlined />} placeholder="Confirm password" />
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
                  Create Account
                </Button>
              </motion.div>
            </Form>
          ),
        },
      ]}
    />

    <Divider plain className="!my-4 text-xs">
      OR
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
        Continue with Google
      </Button>
    </motion.div>
  </div>
)
