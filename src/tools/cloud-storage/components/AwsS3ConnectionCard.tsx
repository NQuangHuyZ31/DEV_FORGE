import React, { useState } from 'react'
import { Alert, Button, Card, Col, Input, Row, Space, Typography, message } from 'antd'
import { CloudUploadOutlined, CopyOutlined, LinkOutlined } from '@ant-design/icons'
import { isAxiosError } from 'axios'
import { useTranslation } from 'react-i18next'
import { KeyGuideTooltip } from '@/core/components/common/KeyGuideTooltip'
import { cloudConnectionsApi } from '../services/cloudConnectionsApi'
import type { CloudConnection } from '../types'

const { Text } = Typography

const S3_CORS_SNIPPET = JSON.stringify([
  {
    AllowedHeaders: ['*'],
    AllowedMethods: ['GET', 'PUT', 'HEAD'],
    AllowedOrigins: ['https://dev-forge-pied.vercel.app', 'http://localhost:5173'],
    ExposeHeaders: ['ETag'],
  },
], null, 2)

export interface AwsS3ConnectionCardProps {
  connection: CloudConnection | null
  onRefresh: () => Promise<void>
}

export const AwsS3ConnectionCard: React.FC<AwsS3ConnectionCardProps> = ({ connection, onRefresh }) => {
  const { t } = useTranslation()
  const meta = (connection?.metadata ?? {}) as Record<string, string>
  const [accessKeyId, setAccessKeyId] = useState('')
  const [secretAccessKey, setSecretAccessKey] = useState('')
  const [region, setRegion] = useState(meta.region ?? 'ap-southeast-1')
  const [bucket, setBucket] = useState(meta.bucket ?? '')
  const [prefix, setPrefix] = useState(meta.prefix ?? 'devforge')
  const [endpoint, setEndpoint] = useState(meta.endpoint ?? '')
  const [publicUrl, setPublicUrl] = useState(meta.public_url ?? '')
  const [saving, setSaving] = useState(false)

  const handleConnect = async () => {
    if (!accessKeyId.trim() || !secretAccessKey.trim() || !region.trim() || !bucket.trim()) {
      message.warning(t('integrations.s3MissingFields'))
      return
    }
    setSaving(true)
    try {
      await cloudConnectionsApi.connect('aws_s3', {
        credentials: { access_key_id: accessKeyId.trim(), secret_access_key: secretAccessKey.trim() },
        config: {
          region: region.trim(),
          bucket: bucket.trim(),
          ...(prefix.trim() ? { prefix: prefix.trim() } : {}),
          ...(endpoint.trim() ? { endpoint: endpoint.trim() } : {}),
          ...(publicUrl.trim() ? { public_url: publicUrl.trim() } : {}),
        },
      })
      setAccessKeyId('')
      setSecretAccessKey('')
      await onRefresh()
      message.success(t('integrations.s3ConnectSuccess'))
    } catch (err) {
      const msg = isAxiosError<{ message?: string }>(err) ? err.response?.data?.message : undefined
      message.error(msg || t('integrations.s3ConnectError'))
    } finally { setSaving(false) }
  }

  const handleDisconnect = async () => {
    setSaving(true)
    try {
      await cloudConnectionsApi.disconnect('aws_s3')
      await onRefresh()
      message.success(t('integrations.s3DisconnectSuccess'))
    } finally { setSaving(false) }
  }

  return (
    <Card
      title={
        <Space>
          <CloudUploadOutlined />
          <Text strong>{t('integrations.s3CardTitle')}</Text>
          <KeyGuideTooltip
            title={t('integrations.s3KeyTooltip')}
            url="https://console.aws.amazon.com/iam/home#/security_credentials"
            ariaLabel="AWS S3 key guide"
          />
        </Space>
      }
    >
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        {connection ? (
          <Alert
            type="success"
            showIcon
            message={t('integrations.s3ConnectedAs', { target: connection.account_username ?? 'AWS S3' })}
            action={<Button size="small" danger loading={saving} onClick={() => void handleDisconnect()}>{t('integrations.disconnect')}</Button>}
          />
        ) : (
          <Text type="secondary">{t('integrations.s3Hint')}</Text>
        )}
        <Row gutter={[10, 10]}>
          <Col xs={24} sm={12}>
            <Input value={accessKeyId} onChange={(e) => setAccessKeyId(e.target.value)} placeholder="Access Key ID (AKIA...)" />
          </Col>
          <Col xs={24} sm={12}>
            <Input.Password
              name="aws-secret-access-key"
              autoComplete="new-password"
              data-lpignore="true"
              data-1p-ignore="true"
              value={secretAccessKey}
              onChange={(e) => setSecretAccessKey(e.target.value)}
              placeholder="Secret Access Key"
            />
          </Col>
          <Col xs={24} sm={12}>
            <Input value={region} onChange={(e) => setRegion(e.target.value)} placeholder="Region (e.g. ap-southeast-1)" />
          </Col>
          <Col xs={24} sm={12}>
            <Input value={bucket} onChange={(e) => setBucket(e.target.value)} placeholder="Bucket name" />
          </Col>
          <Col xs={24} sm={8}>
            <Input value={prefix} onChange={(e) => setPrefix(e.target.value)} placeholder="Folder prefix (devforge)" />
          </Col>
          <Col xs={24} sm={8}>
            <Input value={endpoint} onChange={(e) => setEndpoint(e.target.value)} placeholder={t('integrations.s3EndpointPlaceholder')} />
          </Col>
          <Col xs={24} sm={8}>
            <Input value={publicUrl} onChange={(e) => setPublicUrl(e.target.value)} placeholder={t('integrations.s3PublicUrlPlaceholder')} />
          </Col>
        </Row>
        <Space wrap>
          <Button type="primary" icon={<LinkOutlined />} loading={saving} onClick={() => void handleConnect()}>
            {t('integrations.connectBtn')}
          </Button>
          <Button
            icon={<CopyOutlined />}
            onClick={() => {
              void navigator.clipboard.writeText(S3_CORS_SNIPPET)
              message.success(t('integrations.s3CorsCopied'))
            }}
          >
            {t('integrations.s3CopyCorsBtn')}
          </Button>
        </Space>
      </Space>
    </Card>
  )
}
