import React, { useMemo, useState } from 'react'
import { Alert, Button, Descriptions, Empty, Input, Space, Tabs, Tag, Tooltip, Typography, message } from 'antd'
import { CopyOutlined, DeleteOutlined, DownloadOutlined, SafetyCertificateOutlined, SendOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CodeEditor } from '@/core/components/common/CodeEditor'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { webhookApi } from '../services/webhookApi'
import type { ReplayResult, WebhookRequestItem } from '../types/webhook'
import { buildCurlCommand } from '../utils/hmacSigner'

const { Text } = Typography

export interface RequestDetailPanelProps {
  endpointUrl: string
  request: WebhookRequestItem | null
  onDeleteRequest: (requestId: number) => Promise<void>
  onVerifyInSender: (request: WebhookRequestItem) => void
}

function tryPrettyJson(raw: string): { formatted: string; isJson: boolean } {
  try {
    return { formatted: JSON.stringify(JSON.parse(raw), null, 2), isJson: true }
  } catch {
    return { formatted: raw, isJson: false }
  }
}

export const RequestDetailPanel: React.FC<RequestDetailPanelProps> = ({
  endpointUrl,
  request,
  onDeleteRequest,
  onVerifyInSender,
}) => {
  const { t } = useTranslation()
  const [replayUrl, setReplayUrl] = useState('')
  const [replaying, setReplaying] = useState(false)
  const [replayResult, setReplayResult] = useState<ReplayResult | null>(null)
  const parsedBody = useMemo(() => tryPrettyJson(request?.body ?? ''), [request?.body])

  if (!request) return <Empty description={t('webhookStudio.selectRequestHint')} />

  const handleCopyCurl = async () => {
    try {
      await navigator.clipboard.writeText(buildCurlCommand(endpointUrl, request))
      message.success(t('webhookStudio.curlCopied'))
    } catch {
      message.error(t('webhookStudio.actionError'))
    }
  }

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(request, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    Object.assign(document.createElement('a'), { href: url, download: `webhook-request-${request.id}.json` }).click()
    URL.revokeObjectURL(url)
  }

  const handleReplay = async () => {
    if (!replayUrl.trim()) return
    setReplaying(true)
    setReplayResult(null)
    try {
      const res = await webhookApi.replayRequest(request.endpoint_id, request.id, replayUrl.trim())
      setReplayResult(res)
      message.success(t('webhookStudio.replayDone', { status: res.status }))
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('webhookStudio.actionError')))
    } finally {
      setReplaying(false)
    }
  }

  const headerEntries = Object.entries(request.headers)
  const queryEntries = Object.entries(request.query_params)

  const renderKvTable = (entries: Array<[string, string]>) => (
    <div className="max-h-60 overflow-auto">
      <Descriptions size="small" column={1} bordered className="min-w-0">
        {entries.map(([k, v]) => (
          <Descriptions.Item key={k} label={<span className="font-mono text-xs break-all">{k}</span>}>
            <span className="font-mono text-xs break-all">{String(v)}</span>
          </Descriptions.Item>
        ))}
      </Descriptions>
    </div>
  )

  return (
    <Space orientation="vertical" size="small" className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Space size="small" wrap>
          <Tag color="blue">{request.method}</Tag>
          <Text className="text-xs font-mono">{request.ip_address ?? '-'}</Text>
          <Text type="secondary" className="text-xs">{request.size_bytes} B</Text>
          {request.received_at && <Text type="secondary" className="text-xs">{new Date(request.received_at).toLocaleString()}</Text>}
        </Space>
        <Space size={4} wrap>
          <Button size="small" icon={<SafetyCertificateOutlined />} onClick={() => onVerifyInSender(request)}>{t('webhookStudio.verifyInSender')}</Button>
          <Button size="small" icon={<CopyOutlined />} onClick={() => void handleCopyCurl()}>{t('webhookStudio.copyCurl')}</Button>
          <Tooltip title={t('webhookStudio.exportJson')}><Button size="small" icon={<DownloadOutlined />} onClick={handleExport} /></Tooltip>
          <Tooltip title={t('common.delete')}><Button size="small" danger icon={<DeleteOutlined />} onClick={() => void onDeleteRequest(request.id)} /></Tooltip>
        </Space>
      </div>

      <Space.Compact className="w-full" size="small">
        <Input placeholder="https://your-target.example.com/webhook" value={replayUrl} onChange={(e) => setReplayUrl(e.target.value)} />
        <Button type="primary" icon={<SendOutlined />} loading={replaying} disabled={!replayUrl.trim()} onClick={() => void handleReplay()}>
          {t('webhookStudio.replayBtn')}
        </Button>
      </Space.Compact>

      {replayResult && (
        <Alert
          type={replayResult.status >= 200 && replayResult.status < 300 ? 'success' : 'warning'}
          showIcon
          title={`HTTP ${replayResult.status} · ${replayResult.latency_ms}ms`}
          description={replayResult.body ? <pre className="text-xs m-0 max-h-24 overflow-auto whitespace-pre-wrap break-all">{replayResult.body}</pre> : undefined}
        />
      )}

      <Tabs
        size="small"
        items={[
          {
            key: 'body',
            label: t('webhookStudio.tabBody'),
            children: request.body
              ? <CodeEditor value={parsedBody.formatted} readOnly language={parsedBody.isJson ? 'json' : 'text'} height="240px" />
              : <Empty description={t('webhookStudio.emptyBody')} />,
          },
          {
            key: 'headers',
            label: `${t('webhookStudio.tabHeaders')} (${headerEntries.length})`,
            children: renderKvTable(headerEntries),
          },
          {
            key: 'query',
            label: `${t('webhookStudio.tabQuery')} (${queryEntries.length})`,
            children: queryEntries.length === 0 ? <Empty description={t('webhookStudio.emptyQuery')} /> : renderKvTable(queryEntries),
          },
        ]}
      />
    </Space>
  )
}
