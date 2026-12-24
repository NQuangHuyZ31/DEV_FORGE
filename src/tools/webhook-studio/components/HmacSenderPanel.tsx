import React, { useEffect, useState } from 'react'
import { Alert, Button, Card, Col, Collapse, Input, Row, Select, Space, Switch, Tag, Typography, message } from 'antd'
import { CheckCircleOutlined, KeyOutlined, LinkOutlined, SendOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CodeEditor } from '@/core/components/common/CodeEditor'
import { useAuth } from '@/core/hooks/useAuth'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { useAppDispatch, useAppSelector } from '@/core/store/hooks'
import { DEFAULT_WEBHOOK_PAYLOAD, HMAC_PRESET_OPTIONS, WEBHOOK_HTTP_METHODS } from '../configs/webhookConfig'
import { WEBHOOK_PAYLOAD_TEMPLATES } from '../configs/webhookTemplates'
import { webhookApi } from '../services/webhookApi'
import { addSentHistory, clearSenderDraft, clearSentHistory, selectWebhookStudio } from '../store/webhookSlice'
import type { HmacPreset } from '../types/webhook'
import { type HeaderRow, recordToRows, rowsToRecord } from '../utils/headerRows'
import { generateWebhookSignature, verifyWebhookSignature } from '../utils/hmacSigner'
import { KeyValueRows } from './KeyValueRows'
import { SentHistoryCard } from './SentHistoryCard'

const { Text } = Typography

export const HmacSenderPanel: React.FC = () => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const dispatch = useAppDispatch()
  const { endpoints, selectedEndpointId, senderDraft, sentHistory } = useAppSelector(selectWebhookStudio)
  const activeEndpoint = endpoints.find((e) => e.id === selectedEndpointId) ?? endpoints[0] ?? null

  const [method, setMethod] = useState('POST')
  const [url, setUrl] = useState('')
  const [preset, setPreset] = useState<HmacPreset>(() => senderDraft?.preset ?? 'github')
  const [secret, setSecret] = useState('whsec_devforge_secret')
  const [customHeader, setCustomHeader] = useState('X-Webhook-Signature')
  const [headerRows, setHeaderRows] = useState<HeaderRow[]>([])
  const [viaBackend, setViaBackend] = useState(Boolean(user))
  const [payload, setPayload] = useState(() => senderDraft?.payload ?? DEFAULT_WEBHOOK_PAYLOAD)
  const [sending, setSending] = useState(false)
  const [generatedSig, setGeneratedSig] = useState<{ headerName: string; headerValue: string } | null>(null)
  const [sendResult, setSendResult] = useState<{ status: number; body: string } | null>(null)
  const [receivedSig, setReceivedSig] = useState(() => senderDraft?.receivedSignature ?? '')
  const [verifyOut, setVerifyOut] = useState<{ valid: boolean; expected: string } | null>(null)

  useEffect(() => {
    if (senderDraft) dispatch(clearSenderDraft())
  }, [senderDraft, dispatch])

  const handleGenerate = async () => {
    if (preset === 'none') { setGeneratedSig(null); return null }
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
      const headers: Record<string, string> = { 'Content-Type': 'application/json', ...rowsToRecord(headerRows) }
      if (sig?.headerName) headers[sig.headerName] = sig.headerValue
      const res = viaBackend && user
        ? await webhookApi.sendOutboundViaBackend(url.trim(), method, headers, payload)
        : await webhookApi.sendOutboundWebhook(url.trim(), method, headers, payload)
      setSendResult({ status: res.status, body: res.body })
      dispatch(addSentHistory({ id: String(Date.now()), method, url: url.trim(), preset, status: res.status, viaBackend: Boolean(viaBackend && user), payload, headers, responseBody: res.body, sentAt: new Date().toISOString() }))
      message.success(t('webhookStudio.outboundSent', { status: res.status }))
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('webhookStudio.actionError')))
    } finally { setSending(false) }
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={14}>
        <Card
          size="small"
          title={t('webhookStudio.senderTitle')}
          extra={
            <Select
              size="small"
              className="w-36 sm:w-44"
              placeholder={t('webhookStudio.templatePlaceholder')}
              value={undefined}
              onChange={(key) => { const tpl = WEBHOOK_PAYLOAD_TEMPLATES.find((x) => x.key === key); if (tpl) { setPreset(tpl.preset); setPayload(tpl.payload) } }}
              options={WEBHOOK_PAYLOAD_TEMPLATES.map((tpl) => ({ value: tpl.key, label: tpl.label }))}
            />
          }
        >
          <Space orientation="vertical" size="small" className="w-full">
            <div className="flex flex-col sm:flex-row gap-2 w-full">
              <Space.Compact className="w-full flex-1 min-w-0">
                <Select value={method} onChange={setMethod} style={{ width: 98 }} options={WEBHOOK_HTTP_METHODS} />
                <Input className="min-w-0" placeholder="https://example.com/webhook" value={url} onChange={(e) => setUrl(e.target.value)} />
              </Space.Compact>
              {activeEndpoint && (
                <Button className="w-full sm:w-auto shrink-0" icon={<LinkOutlined />} onClick={() => setUrl(activeEndpoint.url)}>
                  {t('webhookStudio.useEndpointBtn')}
                </Button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Select value={preset} onChange={(v) => { setPreset(v); if (v === 'none') setGeneratedSig(null) }} options={HMAC_PRESET_OPTIONS.map((o) => ({ value: o.value, label: o.value === 'none' ? t('webhookStudio.noSigOption') : o.label }))} />
              {preset !== 'none' && <Input.Password name="webhook-hmac-secret" autoComplete="new-password" placeholder={t('webhookStudio.secretPlaceholder')} value={secret} onChange={(e) => setSecret(e.target.value)} />}
            </div>
            {preset === 'custom' && <Input size="small" placeholder="X-Webhook-Signature" value={customHeader} onChange={(e) => setCustomHeader(e.target.value)} />}
            <Collapse size="small" items={[{ key: 'hdrs', label: `${t('webhookStudio.customHeadersLabel')} (${headerRows.length})`, children: <KeyValueRows rows={headerRows} onChange={setHeaderRows} addLabel={t('webhookStudio.addHeaderBtn')} /> }]} />
            <CodeEditor value={payload} onChange={setPayload} language="json" enableJsonLint height="180px" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Space wrap>
                {preset !== 'none' && <Button icon={<KeyOutlined />} onClick={() => void handleGenerate()}>{t('webhookStudio.signOnlyBtn')}</Button>}
                <Button type="primary" icon={<SendOutlined />} loading={sending} disabled={!url.trim()} onClick={() => void handleSend()}>{t('webhookStudio.sendSignedBtn')}</Button>
              </Space>
              {user && <Space size={6}><Switch size="small" checked={viaBackend} onChange={setViaBackend} /><Text className="text-xs">{t('webhookStudio.viaBackendLabel')}</Text></Space>}
            </div>
            {generatedSig && <Alert type="info" showIcon title={<span className="text-xs font-mono break-all">{`${generatedSig.headerName}: ${generatedSig.headerValue}`}</span>} />}
            {sendResult && <Alert type={sendResult.status >= 200 && sendResult.status < 300 ? 'success' : 'warning'} showIcon title={`HTTP ${sendResult.status}`} description={sendResult.body ? <pre className="text-xs m-0 max-h-24 overflow-auto whitespace-pre-wrap break-all">{sendResult.body}</pre> : undefined} />}
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={10}>
        <Space orientation="vertical" size="middle" className="w-full">
          <Card size="small" title={t('webhookStudio.verifyTitle')}>
            <Space orientation="vertical" size="small" className="w-full">
              <Text type="secondary" className="text-xs">{t('webhookStudio.verifyDesc')}</Text>
              <Input placeholder={t('webhookStudio.receivedSigPlaceholder')} value={receivedSig} onChange={(e) => setReceivedSig(e.target.value)} />
              <Button icon={<CheckCircleOutlined />} disabled={!receivedSig.trim() || preset === 'none'} onClick={() => void verifyWebhookSignature(preset, secret, payload, receivedSig).then(setVerifyOut)}>{t('webhookStudio.verifyBtn')}</Button>
              {verifyOut && <Alert type={verifyOut.valid ? 'success' : 'error'} showIcon title={<Tag color={verifyOut.valid ? 'green' : 'red'}>{verifyOut.valid ? t('webhookStudio.sigValid') : t('webhookStudio.sigInvalid')}</Tag>} description={<Text className="text-xs font-mono break-all">{verifyOut.expected}</Text>} />}
            </Space>
          </Card>
          <SentHistoryCard
            items={sentHistory}
            onClear={() => dispatch(clearSentHistory())}
            onReplayItem={(item) => { setMethod(item.method); setUrl(item.url); setPreset(item.preset); setPayload(item.payload); setHeaderRows(recordToRows(item.headers)) }}
          />
        </Space>
      </Col>
    </Row>
  )
}
