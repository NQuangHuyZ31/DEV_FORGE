import React, { useState } from 'react'
import { Alert, Button, Input, Space, Typography, theme } from 'antd'
import { ArrowLeftOutlined, KeyOutlined, SafetyOutlined } from '@ant-design/icons'
import { motion } from 'framer-motion'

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
            Two-Factor Verification
          </Text>
          <Text type="secondary" className="text-xs">
            {useRecovery
              ? 'Enter one of your saved recovery codes.'
              : 'Enter the 6-digit code from your authenticator app.'}
          </Text>
        </div>
      </div>

      <Alert
        type="info"
        showIcon
        message="Two-Factor Authentication Required"
        description={
          useRecovery
            ? 'Enter an unused recovery code (e.g. XXXX-XXXX) to sign in.'
            : 'Enter the 6-digit verification code from your authenticator app.'
        }
      />

      {useRecovery ? (
        <Input
          size="large"
          prefix={<KeyOutlined />}
          placeholder="XXXX-XXXX recovery code"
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
          {useRecovery ? 'Use 6-digit OTP instead' : 'Use a recovery code instead'}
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
            Verify &amp; Sign In
          </Button>
        </motion.div>
        <Button icon={<ArrowLeftOutlined />} block onClick={onBack}>
          Back
        </Button>
      </Space>
    </div>
  )
}
