import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Card, Input, Space, Spin, Typography } from 'antd'
import { SafetyOutlined } from '@ant-design/icons'
import { useAuth } from '@/core/hooks/useAuth'

const { Title } = Typography

export const AuthCallbackPage: React.FC = () => {
  const { completeOAuthToken, verifyTwoFactor } = useAuth()
  const navigate = useNavigate()
  const [otpCode, setOtpCode] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [runtimeError, setRuntimeError] = useState<string | null>(null)

  const params = useMemo(() => {
    const hash = window.location.hash.replace(/^#/, '')
    return new URLSearchParams(hash)
  }, [])

  const token = params.get('token')
  const requires2fa = params.get('requires_2fa') === '1'
  const challengeToken = params.get('challenge_token')
  const callbackError = params.get('error')

  useEffect(() => {
    if (!token) return
    let active = true
    void completeOAuthToken(token)
      .then(() => {
        if (active) void navigate('/', { replace: true })
      })
      .catch(() => {
        if (active) setRuntimeError('Failed to verify Google login session.')
      })
    return () => {
      active = false
    }
  }, [completeOAuthToken, navigate, token])

  const handleVerify2FA = async () => {
    if (!challengeToken || !otpCode.trim()) return
    setSubmitting(true)
    setRuntimeError(null)
    try {
      await verifyTwoFactor(challengeToken, otpCode)
      void navigate('/', { replace: true })
    } catch {
      setRuntimeError('Invalid or expired 2FA code.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ maxWidth: 440, margin: '48px auto' }}>
      <Card>
        <Title level={4} style={{ marginTop: 0 }}>Completing Google Sign-In</Title>
        {(callbackError || runtimeError) && (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Alert type="error" showIcon message={callbackError || runtimeError} />
            <Button onClick={() => void navigate('/login')}>Back to Sign In</Button>
          </Space>
        )}

        {!callbackError && !runtimeError && requires2fa && challengeToken && (
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Alert type="info" showIcon message="Enter your 2FA code to finish Google sign-in." />
            <Input
              prefix={<SafetyOutlined />}
              placeholder="6-digit OTP or recovery code"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              onPressEnter={handleVerify2FA}
            />
            <Button type="primary" loading={submitting} onClick={handleVerify2FA}>Verify &amp; Continue</Button>
          </Space>
        )}

        {!callbackError && !runtimeError && !requires2fa && (
          <div style={{ textAlign: 'center', padding: 24 }}>
            <Spin size="large" />
          </div>
        )}
      </Card>
    </div>
  )
}
