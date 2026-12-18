import React from 'react'
import { Alert, Typography, theme } from 'antd'
import { AnimatePresence, motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { useRouteSeo } from '@/core/hooks/useRouteSeo'
import { AuthBrandPanel } from './AuthBrandPanel'
import { AuthForms } from './AuthForms'
import { AuthTwoFactorStep } from './AuthTwoFactorStep'
import { useAuthForm } from './hooks/useAuthForm'

const { Title, Text } = Typography

export const AuthPage: React.FC = () => {
  const { t } = useTranslation()
  const { token } = theme.useToken()
  const auth = useAuthForm()

  useRouteSeo({
    pathname: '/login',
    title: `${t('auth.accountTitle')} — DevForge`,
    description: t('auth.accountSubtitle'),
    noIndex: true,
  })

  return (
    <motion.div
      initial={{ opacity: 0, y: 22, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-[960px] grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden backdrop-blur-xl"
      style={{
        background: `${token.colorBgContainer}e6`,
        border: `1px solid ${token.colorBorderSecondary}`,
        boxShadow: `0 24px 60px -15px rgba(0, 0, 0, 0.35), 0 0 0 1px ${token.colorBorderSecondary}`,
      }}
    >
      <div className="lg:col-span-5">
        <AuthBrandPanel />
      </div>

      <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
        <div className="mb-2">
          <Title level={3} className="!m-0 !tracking-tight">
            {t('auth.accountTitle')}
          </Title>
          <Text type="secondary" className="text-sm">
            {t('auth.accountSubtitle')}
          </Text>
        </div>

        <AnimatePresence mode="wait">
          {auth.error && (
            <motion.div
              key={auth.error}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <Alert type="error" showIcon message={auth.error} className="!mt-4" />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {auth.challengeToken ? (
            <motion.div
              key="2fa-step"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.24 }}
            >
              <AuthTwoFactorStep
                otpCode={auth.otpCode}
                submitting={auth.submitting}
                onOtpCodeChange={auth.setOtpCode}
                onVerify={auth.handleVerify2FA}
                onBack={auth.resetChallenge}
              />
            </motion.div>
          ) : (
            <motion.div
              key="auth-forms"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.24 }}
            >
              <AuthForms
                submitting={auth.submitting}
                onLogin={auth.handleLogin}
                onRegister={auth.handleRegister}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
