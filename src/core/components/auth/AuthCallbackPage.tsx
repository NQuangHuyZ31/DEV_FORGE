import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Input, Space, Spin, Typography, theme } from 'antd'
import { GoogleOutlined, SafetyOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/core/hooks/useAuth'

const { Title, Text } = Typography

export const AuthCallbackPage: React.FC = () => {
  const { t } = useTranslation()
  const { token: themeToken } = theme.useToken()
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
  const refreshToken = params.get('refresh_token')
  const requires2fa = params.get('requires_2fa') === '1'
  const challengeToken = params.get('challenge_token')
  const callbackError = params.get('error')

  useEffect(() => {
    if (!token) return
    let active = true
    void completeOAuthToken(token, refreshToken)
      .then(() => {
        if (active) void navigate('/', { replace: true })
      })
      .catch(() => {
        if (active) setRuntimeError(t('auth.oauthFailed'))
      })
    return () => {
      active = false
    }
  }, [completeOAuthToken, navigate, refreshToken, t, token])

  const handleVerify2FA = async () => {
    if (!challengeToken || !otpCode.trim()) return
    setSubmitting(true)
    setRuntimeError(null)
    try {
      await verifyTwoFactor(challengeToken, otpCode)
      void navigate('/', { replace: true })
    } catch {
      setRuntimeError(t('auth.oauthInvalid2fa'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-180px)] flex items-center justify-center py-8 px-4">
      <div
        className="auth-card-enter w-full max-w-[440px] rounded-2xl p-6 sm:p-8"
        style={{
          background: themeToken.colorBgContainer,
          border: `1px solid ${themeToken.colorBorderSecondary}`,
          boxShadow: '0 20px 50px -12px rgba(0, 0, 0, 0.25)',
        }}
      >
        <Space align="center" className="mb-4">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center text-base"
            style={{ background: `${themeToken.colorPrimary}1f`, color: themeToken.colorPrimary }}
          >
            <GoogleOutlined />
          </div>
          <div>
            <Title level={4} className="!m-0">{t('auth.oauthTitle')}</Title>
            <Text type="secondary" className="text-xs">{t('auth.oauthSubtitle')}</Text>
          </div>
        </Space>

        {(callbackError || runtimeError) && (
          <Space orientation="vertical" className="w-full mt-2">
            <Alert type="error" showIcon title={callbackError || runtimeError} />
            <Button block size="large" onClick={() => void navigate('/login')}>{t('auth.backToSignIn')}</Button>
          </Space>
        )}

        {!callbackError && !runtimeError && requires2fa && challengeToken && (
          <Space orientation="vertical" className="w-full mt-2" size="middle">
            <Alert type="info" showIcon title={t('auth.oauth2faPrompt')} />
            <Input
              size="large"
              prefix={<SafetyOutlined />}
              placeholder={t('auth.otpOrRecoveryPlaceholder')}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              onPressEnter={handleVerify2FA}
            />
            <Button type="primary" size="large" block loading={submitting} onClick={handleVerify2FA} className="auth-primary-btn">
              {t('auth.verifyAndContinue')}
            </Button>
          </Space>
        )}

        {!callbackError && !runtimeError && !requires2fa && (
          <div className="text-center py-8">
            <Spin size="large" />
          </div>
        )}
      </div>
    </div>
  )
}
