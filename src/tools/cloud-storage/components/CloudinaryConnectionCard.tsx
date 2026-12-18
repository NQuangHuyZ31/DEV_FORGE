import React, { useState } from 'react'
import { Alert, Button, Card, Col, Input, Row, Space, Typography, message } from 'antd'
import { CloudOutlined, LinkOutlined } from '@ant-design/icons'
import { isAxiosError } from 'axios'
import { useTranslation } from 'react-i18next'
import { KeyGuideTooltip } from '@/core/components/common/KeyGuideTooltip'
import { cloudConnectionsApi } from '../services/cloudConnectionsApi'
import type { CloudConnection } from '../types'

const { Text } = Typography

export interface CloudinaryConnectionCardProps {
  connection: CloudConnection | null
  onRefresh: () => Promise<void>
}

export const CloudinaryConnectionCard: React.FC<CloudinaryConnectionCardProps> = ({ connection, onRefresh }) => {
  const { t } = useTranslation()
  const meta = (connection?.metadata ?? {}) as Record<string, string>
  const [cloudName, setCloudName] = useState(meta.cloud_name ?? '')
  const [apiKey, setApiKey] = useState('')
  const [apiSecret, setApiSecret] = useState('')
  const [folder, setFolder] = useState(meta.folder ?? 'devforge')
  const [saving, setSaving] = useState(false)

  const handleConnect = async () => {
    if (!cloudName.trim() || !apiKey.trim() || !apiSecret.trim()) {
      message.warning(t('integrations.cloudinaryMissingFields'))
      return
    }
    setSaving(true)
    try {
      await cloudConnectionsApi.connect('cloudinary', {
        credentials: { api_key: apiKey.trim(), api_secret: apiSecret.trim() },
        config: {
          cloud_name: cloudName.trim(),
          ...(folder.trim() ? { folder: folder.trim() } : {}),
        },
      })
      setApiKey('')
      setApiSecret('')
      await onRefresh()
      message.success(t('integrations.cloudinaryConnectSuccess'))
    } catch (err) {
      const msg = isAxiosError<{ message?: string }>(err) ? err.response?.data?.message : undefined
      message.error(msg || t('integrations.cloudinaryConnectError'))
    } finally { setSaving(false) }
  }

  const handleDisconnect = async () => {
    setSaving(true)
    try {
      await cloudConnectionsApi.disconnect('cloudinary')
      await onRefresh()
      message.success(t('integrations.cloudinaryDisconnectSuccess'))
    } finally { setSaving(false) }
  }

  return (
    <Card
      title={
        <Space>
          <CloudOutlined />
          <Text strong>{t('integrations.cloudinaryCardTitle')}</Text>
          <KeyGuideTooltip
            title={t('integrations.cloudinaryKeyTooltip')}
            url="https://console.cloudinary.com/settings/api-keys"
            ariaLabel="Cloudinary key guide"
          />
        </Space>
      }
    >
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        {connection ? (
          <Alert
            type="success"
            showIcon
            message={t('integrations.cloudinaryConnectedAs', { cloud: connection.account_username ?? 'Cloudinary' })}
            action={<Button size="small" danger loading={saving} onClick={() => void handleDisconnect()}>{t('integrations.disconnect')}</Button>}
          />
        ) : (
          <Text type="secondary">{t('integrations.cloudinaryHint')}</Text>
        )}
        <Row gutter={[10, 10]}>
          <Col xs={24} sm={12}>
            <Input value={cloudName} onChange={(e) => setCloudName(e.target.value)} placeholder="Cloud Name" />
          </Col>
          <Col xs={24} sm={12}>
            <Input value={folder} onChange={(e) => setFolder(e.target.value)} placeholder="Folder (devforge)" />
          </Col>
          <Col xs={24} sm={12}>
            <Input value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="API Key" />
          </Col>
          <Col xs={24} sm={12}>
            <Input.Password
              name="cloudinary-api-secret"
              autoComplete="new-password"
              data-lpignore="true"
              data-1p-ignore="true"
              value={apiSecret}
              onChange={(e) => setApiSecret(e.target.value)}
              placeholder="API Secret"
            />
          </Col>
        </Row>
        <Button type="primary" icon={<LinkOutlined />} loading={saving} onClick={() => void handleConnect()}>
          {t('integrations.connectBtn')}
        </Button>
      </Space>
    </Card>
  )
}
