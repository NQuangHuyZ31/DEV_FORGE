import React from 'react'
import { Alert, Button, Input, Space, Typography, theme } from 'antd'
import { ArrowLeftOutlined, SafetyOutlined } from '@ant-design/icons'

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

  return (
    <div className="auth-step-enter flex flex-col gap-4 mt-4">
      <div className="flex items-center gap-3">
        <div
          className="auth-shield-pulse w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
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
            Enter the 6-digit authenticator code or recovery key.
          </Text>
        </div>
      </div>

      <Alert
        type="info"
        showIcon
        message="Two-Factor Authentication Required"
        description="Enter the 6-digit code from your authenticator app or a recovery code."
      />

      <Input
        size="large"
        prefix={<SafetyOutlined />}
        placeholder="6-digit OTP or XXXX-XXXX recovery code"
        value={otpCode}
        onChange={(e) => onOtpCodeChange(e.target.value)}
        onPressEnter={onVerify}
        autoFocus
      />

      <Space className="w-full" direction="vertical" size="small">
        <Button
          type="primary"
          size="large"
          block
          loading={submitting}
          onClick={onVerify}
          className="auth-primary-btn"
        >
          Verify &amp; Sign In
        </Button>
        <Button icon={<ArrowLeftOutlined />} block onClick={onBack}>
          Back
        </Button>
      </Space>
    </div>
  )
}
