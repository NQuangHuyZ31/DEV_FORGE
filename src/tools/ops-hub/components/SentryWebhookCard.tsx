import React, { useState } from 'react'
import axios from 'axios'
import { Alert, Button, Collapse, Input, Popconfirm, Space, Tag, Typography, message } from 'antd'
import { CopyOutlined, SendOutlined, SyncOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { copyToClipboard } from '@/core/utils/clipboard'
import { opsApi } from '../services/opsApi'

const { Text } = Typography

export interface SentryWebhookCardProps {
  webhookUrl: string
  lastWebhookAt?: string | null
  onRotated: (url: string) => void
}

export const SentryWebhookCard: React.FC<SentryWebhookCardProps> = ({ webhookUrl, lastWebhookAt, onRotated }) => {
  const { t } = useTranslation()
  const [rotating, setRotating] = useState(false)
  const [testing, setTesting] = useState(false)

  const handleCopy = async () => {
    if (!webhookUrl) return
    const res = await copyToClipboard(webhookUrl)
    if (res.success) message.success(t('opsHub.webhookCopied'))
    else message.error(t('opsHub.webhookError'))
  }

  const handleRotate = async () => {
    setRotating(true)
    try {
      const res = await opsApi.rotateSentryWebhook()
      onRotated(res.webhook_url)
      message.success(t('opsHub.webhookRotated'))
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('opsHub.sentryError')))
    } finally {
      setRotating(false)
    }
  }

  const handleTest = async () => {
    if (!webhookUrl) return
    setTesting(true)
    try {
      await axios.post(webhookUrl, {
        project_name: 'devforge-test',
        level: 'error',
        message: 'DevForge Webhook Test Alert',
        culprit: 'SentryWebhookCard.tsx',
      })
      message.success(t('opsHub.webhookTestSent'))
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('opsHub.webhookError')))
    } finally {
      setTesting(false)
    }
  }

  return (
    <Collapse
      size="small"
      items={[{
        key: 'sentry-webhook',
        label: (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
            <span className="min-w-0 break-words">{t('opsHub.sentryWebhookTitle')}</span>
            {lastWebhookAt && (
              <Tag color="green" className="!m-0 !whitespace-normal break-words max-w-full">
                {t('opsHub.lastWebhookAt', { time: new Date(lastWebhookAt).toLocaleString() })}
              </Tag>
            )}
          </div>
        ),
        children: (
          <Space orientation="vertical" size="small" className="w-full">
            <Text type="secondary" className="text-xs">{t('opsHub.sentryWebhookDesc')}</Text>
            <div className="flex flex-col sm:flex-row gap-2 w-full">
              <Input size="small" readOnly value={webhookUrl} className="w-full sm:flex-1" />
              <Space wrap size="small">
                <Button size="small" icon={<CopyOutlined />} disabled={!webhookUrl} onClick={() => void handleCopy()}>
                  {t('opsHub.copyWebhookBtn')}
                </Button>
                <Button size="small" icon={<SendOutlined />} loading={testing} disabled={!webhookUrl} onClick={() => void handleTest()}>
                  {t('opsHub.testWebhookBtn')}
                </Button>
                <Popconfirm
                  title={t('opsHub.rotateWebhookConfirm')}
                  onConfirm={() => void handleRotate()}
                  okText={t('common.confirm')}
                  cancelText={t('common.cancel')}
                >
                  <Button size="small" icon={<SyncOutlined />} loading={rotating}>
                    {t('opsHub.rotateWebhookBtn')}
                  </Button>
                </Popconfirm>
              </Space>
            </div>
            <Alert
              type="info"
              showIcon
              title={t('opsHub.sentryGuideTitle')}
              description={
                <div className="text-xs space-y-1">
                  <div>{t('opsHub.sentryGuideStep1')}</div>
                  <div>{t('opsHub.sentryGuideStep2')}</div>
                  <div>{t('opsHub.sentryGuideStep3')}</div>
                </div>
              }
            />
          </Space>
        ),
      }]}
    />
  )
}
