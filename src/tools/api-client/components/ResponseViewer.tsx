import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, Tag, Typography, Space, Alert, Spin, Empty, Button, Radio, Tooltip } from 'antd'
import { DownloadOutlined, ThunderboltOutlined } from '@ant-design/icons'
import type { HttpResponse, HttpErrorInfo } from '@/core/types/http'
import { downloadBlob } from '@/core/utils/file'
import { StatusBadge } from '@/core/components/common/StatusBadge'
import { CopyButton } from '@/core/components/common/CopyButton'
import { ResponseBodyTabs } from './ResponseBodyTabs'
import type { ApiAssertionResult } from '../types/apiClient'

const { Text, Paragraph } = Typography

interface ResponseViewerProps {
  loading: boolean
  response: HttpResponse | null
  errorInfo: HttpErrorInfo | null
  assertionResults?: ApiAssertionResult[]
  onOpenCorsGuide: () => void
  onRetryWithProxy?: () => void
}

export const ResponseViewer: React.FC<ResponseViewerProps> = ({
  loading,
  response,
  errorInfo,
  assertionResults,
  onOpenCorsGuide,
  onRetryWithProxy,
}) => {
  const { t } = useTranslation()
  const [rawView, setRawView] = useState<boolean>(false)

  const handleDownloadResponse = () => {
    if (!response) return
    downloadBlob(
      response.body,
      `response-${Date.now()}.${response.isJson ? 'json' : 'txt'}`,
      response.contentType || 'application/json'
    )
  }

  return (
    <Card
      title={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', flexWrap: 'wrap', gap: 8 }}>
          <Space size="middle" wrap>
            <Text strong>{t('apiClient.responseTitle')}</Text>
            {response && (
              <>
                <StatusBadge status={response.status} statusText={response.statusText} />
                <Tag color="blue">{response.durationMs} ms</Tag>
                <Tag color="default">
                  {response.sizeBytes < 1024
                    ? `${response.sizeBytes} B`
                    : `${(response.sizeBytes / 1024).toFixed(1)} KB`}
                </Tag>
                {response.contentType && (
                  <Tag color="cyan" style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {response.contentType.split(';')[0]}
                  </Tag>
                )}
                {response.isProxied && (
                  <Tag color="purple">
                    <ThunderboltOutlined style={{ marginRight: 3 }} />
                    {t('apiClient.proxiedBypass')}
                  </Tag>
                )}
              </>
            )}
          </Space>
          {response && (
            <Space wrap>
              <Radio.Group size="small" value={rawView} onChange={(e) => setRawView(e.target.value)}>
                <Radio.Button value={false}>{t('apiClient.formatted')}</Radio.Button>
                <Radio.Button value={true}>{t('apiClient.raw')}</Radio.Button>
              </Radio.Group>
              <CopyButton text={response.body} size="small" />
              <Tooltip title={t('apiClient.downloadResp')}>
                <Button size="small" icon={<DownloadOutlined />} onClick={handleDownloadResponse} />
              </Tooltip>
            </Space>
          )}
        </div>
      }
      className="response-card"
    >
      {loading && (
        <div style={{ padding: '40px 0', textAlign: 'center' }}>
          <Spin size="large" />
          <div style={{ marginTop: 12 }}>
            <Text type="secondary">{t('apiClient.dispatching')}</Text>
          </div>
        </div>
      )}

      {errorInfo && !loading && (
        <Alert
          type={errorInfo.group === 'cors' || errorInfo.group === 'network' ? 'warning' : 'error'}
          showIcon
          message={errorInfo.title}
          description={
            <div>
              <Paragraph>{errorInfo.message}</Paragraph>
              {errorInfo.hint && (
                <Paragraph type="secondary" style={{ marginBottom: 8 }}>
                  <strong>{t('apiClient.tip')}</strong> {errorInfo.hint}
                </Paragraph>
              )}
              {errorInfo.group === 'cors' && (
                <Space style={{ marginTop: 8 }} wrap>
                  {onRetryWithProxy && (
                    <Button
                      type="primary"
                      size="small"
                      icon={<ThunderboltOutlined />}
                      style={{ background: '#722ed1', borderColor: '#722ed1' }}
                      onClick={onRetryWithProxy}
                    >
                      {t('apiClient.retryProxy')}
                    </Button>
                  )}
                  <Button size="small" onClick={onOpenCorsGuide}>
                    {t('apiClient.viewCorsGuide')}
                  </Button>
                </Space>
              )}
            </div>
          }
          style={{ marginBottom: 16 }}
        />
      )}

      {!loading && response && <ResponseBodyTabs response={response} rawView={rawView} assertionResults={assertionResults} />}

      {!loading && !response && !errorInfo && (
        <Empty
          description={t('apiClient.noResponseYet')}
          style={{ padding: '40px 0' }}
        />
      )}
    </Card>
  )
}
