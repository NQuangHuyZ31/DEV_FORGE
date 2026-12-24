import React, { useState } from 'react'
import { Alert, Button, Card, Col, Input, Row, Select, Space, Tag, Typography, message } from 'antd'
import { CheckCircleOutlined, KeyOutlined, SendOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CodeEditor } from '@/core/components/common/CodeEditor'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { DEFAULT_WEBHOOK_PAYLOAD, HMAC_PRESET_OPTIONS, WEBHOOK_HTTP_METHODS } from '../configs/webhookConfig'
import { webhookApi } from '../services/webhookApi'
import type { HmacPreset } from '../types/webhook'
import { generateWebhookSignature, verifyWebhookSignature } from '../utils/hmacSigner'

const { Text } = Typography

export const HmacSenderPanel: React.FC = () => {
  const { t } = useTranslation()
  const [method, setMethod] = useState('POST')
  const [url, setUrl] = useState('')
  const [preset, setPreset] = useState<HmacPreset>('github')
  const [secret, setSecret] = useState('whsec_devforge_secret')
  const [customHeader, setCustomHeader] = useState('X-Webhook-Signature')
  const [payload, setPayload] = useState(DEFAULT_WEBHOOK_PAYLOAD)
  const [sending, setSending] = useState(false)
  const [generatedSig, setGeneratedSig] = useState<{ headerName: string; headerValue: string } | null>(null)
  const [sendResult, setSendResult] = useState<{ status: number; body: string } | null>(null)
  const [receivedSig, setReceivedSig] = useState('')
  const [verifyOut, setVerifyOut] = useState<{ valid: boolean; expected: string } | null>(null)

  const handleGenerate = async () => {
    if (preset === 'none') {
      setGeneratedSig(null)
      return null
    }
    const res = await generateWebhookSignature(preset, secret, payload, customHeader)
    setGeneratedSig({ headerName: res.headerName, headerValue: res.headerValue })
    return res
  }

  const handleSend = async () => {
    if (!url.trim()) return
    setSending(true)
    setSendResult(null)
    try {
      const sig = await handleGenerate()
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (sig && sig.headerName) {
        headers[sig.headerName] = sig.headerValue
      }
      const res = await webhookApi.sendOutboundWebhook(url.trim(), method, headers, payload)
      setSendResult(res)
      message.success(t('webhookStudio.outboundSent', { status: res.status }))
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('webhookStudio.actionError')))
    } finally {
      setSending(false)
    }
  }

  const handleVerify = async () => {
    if (!receivedSig.trim()) return
    setVerifyOut(await verifyWebhookSignature(preset, secret, payload, receivedSig))
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={14}>
        <Card size="small" title={t('webhookStudio.senderTitle')}>
          <Space orientation="vertical" size="small" className="w-full">
            <Space.Compact className="w-full">
              <Select value={method} onChange={setMethod} style={{ width: 110 }} options={WEBHOOK_HTTP_METHODS} />
              <Input placeholder="https://example.com/webhook" value={url} onChange={(e) => setUrl(e.target.value)} />
            </Space.Compact>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Select
                value={preset}
                onChange={(v) => { setPreset(v); if (v === 'none') setGeneratedSig(null) }}
                options={HMAC_PRESET_OPTIONS.map((o) => ({ value: o.value, label: o.value === 'none' ? t('webhookStudio.noSigOption') : o.label }))}
              />
              {preset !== 'none' && (
                <Input.Password name="webhook-hmac-secret" autoComplete="new-password" placeholder={t('webhookStudio.secretPlaceholder')} value={secret} onChange={(e) => setSecret(e.target.value)} />
              )}
            </div>
            {preset === 'custom' && (
              <Input size="small" placeholder="X-Webhook-Signature" value={customHeader} onChange={(e) => setCustomHeader(e.target.value)} />
            )}
            <CodeEditor value={payload} onChange={setPayload} language="json" enableJsonLint height="200px" />
            <Space wrap>
              {preset !== 'none' && (
                <Button icon={<KeyOutlined />} onClick={() => void handleGenerate()}>{t('webhookStudio.signOnlyBtn')}</Button>
              )}
              <Button type="primary" icon={<SendOutlined />} loading={sending} disabled={!url.trim()} onClick={() => void handleSend()}>
                {t('webhookStudio.sendSignedBtn')}
              </Button>
            </Space>
            {generatedSig && (
              <Alert type="info" showIcon title={`${generatedSig.headerName}: ${generatedSig.headerValue}`} />
            )}
            {sendResult && (
              <Alert
                type={sendResult.status >= 200 && sendResult.status < 300 ? 'success' : 'warning'}
                showIcon
                title={`HTTP ${sendResult.status}`}
                description={sendResult.body ? <pre className="text-xs m-0 max-h-28 overflow-auto">{sendResult.body}</pre> : undefined}
              />
            )}
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={10}>
        <Card size="small" title={t('webhookStudio.verifyTitle')}>
          <Space orientation="vertical" size="small" className="w-full">
            <Text type="secondary" className="text-xs">{t('webhookStudio.verifyDesc')}</Text>
            <Input
              placeholder={t('webhookStudio.receivedSigPlaceholder')}
              value={receivedSig}
              onChange={(e) => setReceivedSig(e.target.value)}
            />
            <Button icon={<CheckCircleOutlined />} disabled={!receivedSig.trim() || preset === 'none'} onClick={() => void handleVerify()}>
              {t('webhookStudio.verifyBtn')}
            </Button>
            {verifyOut && (
              <Alert
                type={verifyOut.valid ? 'success' : 'error'}
                showIcon
                title={<Tag color={verifyOut.valid ? 'green' : 'red'}>{verifyOut.valid ? t('webhookStudio.sigValid') : t('webhookStudio.sigInvalid')}</Tag>}
                description={<Text className="text-xs font-mono break-all">{verifyOut.expected}</Text>}
              />
            )}
          </Space>
        </Card>
      </Col>
    </Row>
  )
}
