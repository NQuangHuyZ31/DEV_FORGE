import React from 'react'
import { Alert, Typography, theme } from 'antd'
import { AuthBrandPanel } from './AuthBrandPanel'
import { AuthForms } from './AuthForms'
import { AuthTwoFactorStep } from './AuthTwoFactorStep'
import { useAuthForm } from './hooks/useAuthForm'

const { Title, Text } = Typography

export const AuthPage: React.FC = () => {
  const { token } = theme.useToken()
  const auth = useAuthForm()

  return (
    <div className="min-h-[calc(100vh-180px)] flex items-center justify-center py-6 px-2 sm:px-4">
      <div
        className="auth-card-enter w-full max-w-[920px] grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden"
        style={{
          background: token.colorBgContainer,
          border: `1px solid ${token.colorBorderSecondary}`,
          boxShadow: `0 20px 50px -12px rgba(0, 0, 0, 0.28), 0 0 0 1px ${token.colorBorderSecondary}`,
        }}
      >
        <div className="lg:col-span-5">
          <AuthBrandPanel />
        </div>

        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <div className="mb-2">
            <Title level={3} className="!m-0">
              DevForge Account
            </Title>
            <Text type="secondary" className="text-sm">
              Sign in with JWT, Google OAuth, or Two-Factor Authentication.
            </Text>
          </div>

          {auth.error && (
            <Alert type="error" showIcon message={auth.error} className="!mt-4 auth-step-enter" />
          )}

          {auth.challengeToken ? (
            <AuthTwoFactorStep
              otpCode={auth.otpCode}
              submitting={auth.submitting}
              onOtpCodeChange={auth.setOtpCode}
              onVerify={auth.handleVerify2FA}
              onBack={auth.resetChallenge}
            />
          ) : (
            <AuthForms
              submitting={auth.submitting}
              onLogin={auth.handleLogin}
              onRegister={auth.handleRegister}
            />
          )}
        </div>
      </div>
    </div>
  )
}
