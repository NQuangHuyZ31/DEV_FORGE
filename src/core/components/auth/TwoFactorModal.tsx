import React, { useState } from 'react'
import { Alert, Button, Input, Modal, Space, Tag, Typography } from 'antd'
import { isAxiosError } from 'axios'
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

function getApiError(err: unknown, fallback: string): string {
  if (isAxiosError<{ message?: string }>(err)) {
    return err.response?.data?.message || fallback
  }
  return fallback
}

export const TwoFactorModal: React.FC<TwoFactorModalProps> = ({ open, onClose }) => {
  const { user, refreshUser } = useAuth()
  const [setupData, setSetupData] = useState<TwoFactorSetupData | null>(null)
  const [code, setCode] = useState('')
  const [useRecovery, setUseRecovery] = useState(false)
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleClose = () => {
    setCode('')
    setError(null)
    setUseRecovery(false)
    setRecoveryCodes(null)
    onClose()
  }

  const handleStartSetup = async () => {
    setLoading(true)
    setError(null)
    try {
      setSetupData(await authApi.setupTwoFactor())
    } catch (err) {
      setError(getApiError(err, 'Could not initialize 2FA setup.'))
    } finally {
      setLoading(false)
    }
  }

  const handleConfirm = async () => {
    if (!code.trim()) return
    setLoading(true)
    setError(null)
    try {
      const res = await authApi.confirmTwoFactor(code.trim())
      setRecoveryCodes(res.recovery_codes)
      setSetupData(null)
      setCode('')
      await refreshUser()
    } catch (err) {
      setError(getApiError(err, 'Invalid 6-digit verification code.'))
    } finally {
      setLoading(false)
    }
  }

  const handleDisable = async () => {
    if (!code.trim()) {
      setError('Please enter your 6-digit OTP or recovery code.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      await authApi.disableTwoFactor(code.trim())
      setCode('')
      setUseRecovery(false)
      setRecoveryCodes(null)
      await refreshUser()
      onClose()
    } catch (err) {
      setError(getApiError(err, 'Invalid verification or recovery code.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal title="Two-Factor Authentication (2FA)" open={open} onCancel={handleClose} footer={null} destroyOnHidden>
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        {error && <Alert type="error" showIcon message={error} />}

        {recoveryCodes ? (
          <>
            <Alert type="success" showIcon message="2FA Enabled! Save these recovery codes in a safe place." />
            <div className="flex flex-wrap gap-1.5">
              {recoveryCodes.map((c) => <Tag key={c}>{c}</Tag>)}
            </div>
            <CopyButton text={recoveryCodes.join('\n')} label="Copy All Recovery Codes" />
          </>
        ) : user?.two_factor_enabled ? (
          <>
            <Alert type="success" showIcon message="2FA is currently active on your account." />
            {useRecovery ? (
              <Input size="large" placeholder="Enter recovery code (XXXX-XXXX)" value={code} onChange={(e) => setCode(e.target.value)} onPressEnter={() => void handleDisable()} />
            ) : (
              <div className="flex justify-center">
                <Input.OTP length={6} size="large" value={code} onChange={setCode} formatter={(str) => str.replace(/\D/g, '')} />
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <Button type="link" size="small" className="!px-0" onClick={() => { setUseRecovery((p) => !p); setCode(''); setError(null) }}>
                {useRecovery ? 'Use 6-digit OTP' : 'Use recovery code'}
              </Button>
              <Button danger loading={loading} disabled={!code.trim()} onClick={() => void handleDisable()}>Disable 2FA</Button>
            </div>
          </>
        ) : setupData ? (
          <>
            <Text>Scan this QR code with Google Authenticator or Authy:</Text>
            <div className="flex justify-center p-3 bg-white rounded-lg">
              <QRCodeSVG value={setupData.otpauth_url} size={176} />
            </div>
            <Space wrap>
              <Text type="secondary">Secret:</Text>
              <Text code>{setupData.secret}</Text>
              <CopyButton text={setupData.secret} size="small" />
            </Space>
            <div className="flex justify-center">
              <Input.OTP length={6} size="large" value={code} onChange={setCode} formatter={(str) => str.replace(/\D/g, '')} />
            </div>
            <Button type="primary" loading={loading} disabled={code.length < 6} onClick={() => void handleConfirm()}>
              Verify &amp; Enable 2FA
            </Button>
          </>
        ) : (
          <>
            <Text>Add an extra layer of security using a TOTP authenticator app.</Text>
            <Button type="primary" loading={loading} onClick={() => void handleStartSetup()}>
              Enable Two-Factor Authentication
            </Button>
          </>
        )}
      </Space>
    </Modal>
  )
}
