import React, { useState } from 'react'
import { Alert, Button, Input, Modal, Space, Tag, Typography } from 'antd'
import { QRCodeSVG } from 'qrcode.react'
import { CopyButton } from '@/core/components/common/CopyButton'
import { useAuth } from '@/core/hooks/useAuth'
import { authApi } from '@/core/services/auth/authApi'
import type { TwoFactorSetupData } from '@/core/types/auth'

const { Text } = Typography

export interface TwoFactorModalProps {
  open: boolean
  onClose: () => void
}

export const TwoFactorModal: React.FC<TwoFactorModalProps> = ({ open, onClose }) => {
  const { user, refreshUser } = useAuth()
  const [setupData, setSetupData] = useState<TwoFactorSetupData | null>(null)
  const [code, setCode] = useState('')
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleStartSetup = async () => {
    setLoading(true)
    setError(null)
    try {
      setSetupData(await authApi.setupTwoFactor())
    } catch {
      setError('Could not initialize 2FA setup.')
    } finally {
      setLoading(false)
    }
  }

  const handleConfirm = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await authApi.confirmTwoFactor(code)
      setRecoveryCodes(res.recovery_codes)
      setSetupData(null)
      setCode('')
      await refreshUser()
    } catch {
      setError('Invalid 6-digit verification code.')
    } finally {
      setLoading(false)
    }
  }

  const handleDisable = async () => {
    setLoading(true)
    setError(null)
    try {
      await authApi.disableTwoFactor(code)
      setCode('')
      setRecoveryCodes(null)
      await refreshUser()
      onClose()
    } catch {
      setError('Invalid verification or recovery code.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal title="Two-Factor Authentication (2FA)" open={open} onCancel={onClose} footer={null} destroyOnHidden>
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        {error && <Alert type="error" showIcon message={error} />}

        {recoveryCodes ? (
          <>
            <Alert type="success" showIcon message="2FA Enabled! Save these recovery codes in a safe place." />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {recoveryCodes.map((c) => <Tag key={c}>{c}</Tag>)}
            </div>
            <CopyButton text={recoveryCodes.join('\n')} label="Copy All Recovery Codes" />
          </>
        ) : user?.two_factor_enabled ? (
          <>
            <Alert type="success" showIcon message="2FA is currently active on your account." />
            <Input
              placeholder="Enter 6-digit OTP or recovery code to disable"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <Button danger loading={loading} onClick={handleDisable}>Disable 2FA</Button>
          </>
        ) : setupData ? (
          <>
            <Text>Scan this QR code with Google Authenticator or Authy:</Text>
            <div style={{ display: 'flex', justifyContent: 'center', padding: 12, background: '#fff', borderRadius: 8 }}>
              <QRCodeSVG value={setupData.otpauth_url} size={176} />
            </div>
            <Space wrap>
              <Text type="secondary">Secret:</Text>
              <Text code>{setupData.secret}</Text>
              <CopyButton text={setupData.secret} size="small" />
            </Space>
            <div className="flex justify-center">
              <Input.OTP
                length={6}
                size="large"
                value={code}
                onChange={setCode}
                formatter={(str) => str.replace(/\D/g, '')}
              />
            </div>
            <Button type="primary" loading={loading} disabled={code.length < 6} onClick={handleConfirm}>
              Verify &amp; Enable 2FA
            </Button>
          </>
        ) : (
          <>
            <Text>Add an extra layer of security using a TOTP authenticator app.</Text>
            <Button type="primary" loading={loading} onClick={handleStartSetup}>Enable Two-Factor Authentication</Button>
          </>
        )}
      </Space>
    </Modal>
  )
}
