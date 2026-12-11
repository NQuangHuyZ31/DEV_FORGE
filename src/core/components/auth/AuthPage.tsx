import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Card, Divider, Form, Input, Space, Tabs, Typography } from 'antd'
import { GoogleOutlined, LockOutlined, MailOutlined, SafetyOutlined, UserOutlined } from '@ant-design/icons'
import { isAxiosError } from 'axios'
import { useAuth } from '@/core/hooks/useAuth'
import { authApi } from '@/core/services/auth/authApi'

const { Title, Text } = Typography

function extractError(err: unknown, fallback: string): string {
  if (isAxiosError<{ message?: string }>(err)) {
    return err.response?.data?.message || err.message || fallback
  }
  return err instanceof Error ? err.message : fallback
}

export const AuthPage: React.FC = () => {
  const { login, register, verifyTwoFactor } = useAuth()
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [challengeToken, setChallengeToken] = useState<string | null>(null)
  const [otpCode, setOtpCode] = useState('')

  const handleLogin = async (values: { email: string; password: string }) => {
    setSubmitting(true)
    setError(null)
    try {
      const res = await login(values.email, values.password)
      if (res.requires_2fa && res.challenge_token) {
        setChallengeToken(res.challenge_token)
      } else {
        void navigate('/')
      }
    } catch (err) {
      setError(extractError(err, 'Invalid credentials'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleRegister = async (values: { name: string; email: string; password: string; confirm: string }) => {
    setSubmitting(true)
    setError(null)
    try {
      await register(values.name, values.email, values.password, values.confirm)
      void navigate('/')
    } catch (err) {
      setError(extractError(err, 'Registration failed'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleVerify2FA = async () => {
    if (!challengeToken || !otpCode.trim()) return
    setSubmitting(true)
    setError(null)
    try {
      await verifyTwoFactor(challengeToken, otpCode)
      void navigate('/')
    } catch (err) {
      setError(extractError(err, 'Invalid 2FA code'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ maxWidth: 440, margin: '32px auto' }}>
      <Card>
        <Title level={4} style={{ marginTop: 0 }}>DevForge Account</Title>
        <Text type="secondary">Sign in with JWT, Google OAuth, or Two-Factor Authentication.</Text>

        {error && <Alert type="error" showIcon message={error} style={{ marginTop: 16 }} />}

        {challengeToken ? (
          <Space direction="vertical" style={{ width: '100%', marginTop: 16 }} size="middle">
            <Alert type="info" showIcon message="Two-Factor Authentication Required" description="Enter the 6-digit code from your authenticator app or a recovery code." />
            <Input
              prefix={<SafetyOutlined />}
              placeholder="6-digit OTP or XXXX-XXXX recovery code"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              onPressEnter={handleVerify2FA}
            />
            <Space>
              <Button type="primary" loading={submitting} onClick={handleVerify2FA}>Verify &amp; Sign In</Button>
              <Button onClick={() => { setChallengeToken(null); setOtpCode('') }}>Back</Button>
            </Space>
          </Space>
        ) : (
          <>
            <Tabs
              style={{ marginTop: 12 }}
              items={[
                {
                  key: 'login',
                  label: 'Sign In',
                  children: (
                    <Form layout="vertical" onFinish={handleLogin}>
                      <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
                        <Input prefix={<MailOutlined />} placeholder="you@example.com" />
                      </Form.Item>
                      <Form.Item name="password" label="Password" rules={[{ required: true }]}>
                        <Input.Password prefix={<LockOutlined />} placeholder="Password" />
                      </Form.Item>
                      <Button type="primary" htmlType="submit" block loading={submitting}>Sign In</Button>
                    </Form>
                  ),
                },
                {
                  key: 'register',
                  label: 'Create Account',
                  children: (
                    <Form layout="vertical" onFinish={handleRegister}>
                      <Form.Item name="name" label="Full Name" rules={[{ required: true }]}>
                        <Input prefix={<UserOutlined />} placeholder="Nguyen Van A" />
                      </Form.Item>
                      <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
                        <Input prefix={<MailOutlined />} placeholder="you@example.com" />
                      </Form.Item>
                      <Form.Item name="password" label="Password" rules={[{ required: true, min: 8 }]}>
                        <Input.Password prefix={<LockOutlined />} placeholder="At least 8 characters" />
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
                        <Input.Password prefix={<LockOutlined />} placeholder="Confirm password" />
                      </Form.Item>
                      <Button type="primary" htmlType="submit" block loading={submitting}>Create Account</Button>
                    </Form>
                  ),
                },
              ]}
            />
            <Divider plain>OR</Divider>
            <Button
              icon={<GoogleOutlined />}
              block
              onClick={() => {
                window.location.href = authApi.getGoogleLoginUrl()
              }}
            >
              Continue with Google
            </Button>
          </>
        )}
      </Card>
    </div>
  )
}
