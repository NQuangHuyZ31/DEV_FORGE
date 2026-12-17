import React, { useState } from 'react'
import { Alert, Button, Input, Space, Typography, theme } from 'antd'
import { ArrowLeftOutlined, KeyOutlined, SafetyOutlined } from '@ant-design/icons'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'

const { Text } = Typography

interface AuthTwoFactorStepProps {
  otpCode: string
  submitting: boolean
  onOtpCodeChange: (value: string) => void
  onVerify: () => void
  onBack: () => void
}

export const AuthTwoFactorStep: React.FC<AuthTwoFactorStepProps> = ({
  otpCode,
  submitting,
  onOtpCodeChange,
  onVerify,
  onBack,
}) => {
  const { t } = useTranslation()
  const { token } = theme.useToken()
  const [useRecovery, setUseRecovery] = useState(false)

  const handleToggleMode = () => {
    setUseRecovery((prev) => !prev)
    onOtpCodeChange('')
  }

  return (
    <div className="flex flex-col gap-4 mt-4">
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
          style={{
            background: `${token.colorPrimary}1f`,
            color: token.colorPrimary,
          }}
        >
          <SafetyOutlined />
        </div>
        <div>
          <Text strong className="block text-sm">
            {t('auth.twoFactorTitle')}
          </Text>
          <Text type="secondary" className="text-xs">
            {useRecovery ? t('auth.recoverySubtitle') : t('auth.otpSubtitle')}
          </Text>
        </div>
      </div>

      <Alert
        type="info"
        showIcon
        message={t('auth.twoFactorRequired')}
        description={useRecovery ? t('auth.recoveryAlertDesc') : t('auth.otpAlertDesc')}
      />

      {useRecovery ? (
        <Input
          size="large"
          prefix={<KeyOutlined />}
          placeholder={t('auth.recoveryPlaceholder')}
          value={otpCode}
          onChange={(e) => onOtpCodeChange(e.target.value)}
          onPressEnter={onVerify}
          autoFocus
        />
      ) : (
        <div className="flex justify-center py-1">
          <Input.OTP
            length={6}
            size="large"
            value={otpCode}
            onChange={onOtpCodeChange}
            formatter={(str) => str.replace(/\D/g, '')}
            autoFocus
          />
        </div>
      )}

      <div className="text-center">
        <Button type="link" size="small" onClick={handleToggleMode} className="!px-0">
          {useRecovery ? t('auth.useOtpInstead') : t('auth.useRecoveryInstead')}
        </Button>
      </div>

      <Space className="w-full" direction="vertical" size="small">
        <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.99 }}>
          <Button
            type="primary"
            size="large"
            block
            loading={submitting}
            disabled={!otpCode.trim()}
            onClick={onVerify}
            className="!h-11 !font-semibold !border-0 !bg-gradient-to-r !from-[#1677ff] !to-[#5b46f6] shadow-md shadow-blue-500/25"
          >
            {t('auth.verifyAndSignIn')}
          </Button>
        </motion.div>
        <Button icon={<ArrowLeftOutlined />} block onClick={onBack}>
          {t('auth.back')}
        </Button>
      </Space>
    </div>
  )
}
