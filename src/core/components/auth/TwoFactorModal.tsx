import React, { useState } from 'react'
import { Alert, Button, Input, Modal, Space, Tag, Typography } from 'antd'
import { isAxiosError } from 'axios'
import { QRCodeSVG } from 'qrcode.react'
import { useTranslation } from 'react-i18next'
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
  return isAxiosError<{ message?: string }>(err) ? (err.response?.data?.message || fallback) : fallback
}

export const TwoFactorModal: React.FC<TwoFactorModalProps> = ({ open, onClose }) => {
  const { t } = useTranslation()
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
      setError(getApiError(err, t('auth.setupError')))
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
      setError(getApiError(err, t('auth.invalidOtp')))
    } finally {
      setLoading(false)
    }
  }

  const handleDisable = async () => {
    if (!code.trim()) {
      setError(t('auth.enterOtpOrRecovery'))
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
      setError(getApiError(err, t('auth.invalidCode')))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal title={t('auth.modalTitle')} open={open} onCancel={handleClose} footer={null} destroyOnHidden>
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        {error && <Alert type="error" showIcon message={error} />}

        {recoveryCodes ? (
          <>
            <Alert type="success" showIcon message={t('auth.enabledSuccess')} />
            <div className="flex flex-wrap gap-1.5">
              {recoveryCodes.map((c) => <Tag key={c}>{c}</Tag>)}
            </div>
            <CopyButton text={recoveryCodes.join('\n')} label={t('auth.copyRecoveryCodes')} />
          </>
        ) : user?.two_factor_enabled ? (
          <>
            <Alert type="success" showIcon message={t('auth.currentlyActive')} />
            {useRecovery ? (
              <Input size="large" placeholder={t('auth.enterRecoveryPlaceholder')} value={code} onChange={(e) => setCode(e.target.value)} onPressEnter={() => void handleDisable()} />
            ) : (
              <div className="flex justify-center">
                <Input.OTP length={6} size="large" value={code} onChange={setCode} formatter={(str) => str.replace(/\D/g, '')} />
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <Button type="link" size="small" className="!px-0" onClick={() => { setUseRecovery((p) => !p); setCode(''); setError(null) }}>
                {useRecovery ? t('auth.useOtpShort') : t('auth.useRecoveryShort')}
              </Button>
              <Button danger loading={loading} disabled={!code.trim()} onClick={() => void handleDisable()}>{t('auth.disable2fa')}</Button>
            </div>
          </>
        ) : setupData ? (
          <>
            <Text>{t('auth.scanQr')}</Text>
            <div className="flex justify-center p-3 bg-white rounded-lg">
              <QRCodeSVG value={setupData.otpauth_url} size={176} />
            </div>
            <Space wrap>
              <Text type="secondary">{t('auth.secretLabel')}</Text>
              <Text code>{setupData.secret}</Text>
              <CopyButton text={setupData.secret} size="small" />
            </Space>
            <div className="flex justify-center">
              <Input.OTP length={6} size="large" value={code} onChange={setCode} formatter={(str) => str.replace(/\D/g, '')} />
            </div>
            <Button type="primary" loading={loading} disabled={code.length < 6} onClick={() => void handleConfirm()}>
              {t('auth.verifyEnable2fa')}
            </Button>
          </>
        ) : (
          <>
            <Text>{t('auth.totpIntro')}</Text>
            <Button type="primary" loading={loading} onClick={() => void handleStartSetup()}>
              {t('auth.enable2faBtn')}
            </Button>
          </>
        )}
      </Space>
    </Modal>
  )
}
