import React, { useState } from 'react'
import { Alert, Button, Card, Col, Input, Row, Space, Typography, message } from 'antd'
import { GithubOutlined, LinkOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { integrationsApi } from '../services/integrationsApi'
import type { IntegrationConnection } from '../types/integration'
import { AwsS3ConnectionCard } from './AwsS3ConnectionCard'
import { CloudinaryConnectionCard } from './CloudinaryConnectionCard'

const { Text } = Typography

export interface ConnectionsPanelProps {
  isAuthenticated: boolean
  connection: IntegrationConnection | null
  connections?: IntegrationConnection[]
  onRefresh: () => Promise<void>
}

export const ConnectionsPanel: React.FC<ConnectionsPanelProps> = ({
  isAuthenticated,
  connection,
  connections = [],
  onRefresh,
}) => {
  const { t } = useTranslation()
  const [tokenInput, setTokenInput] = useState('')
  const [saving, setSaving] = useState(false)

  const githubConn = connections.find((c) => c.provider === 'github') ?? connection
  const s3Conn = connections.find((c) => c.provider === 'aws_s3') ?? null
  const cloudinaryConn = connections.find((c) => c.provider === 'cloudinary') ?? null

  const handleConnect = async () => {
    if (!tokenInput.trim()) return
    setSaving(true)
    try {
      await integrationsApi.connect('github', tokenInput.trim())
      setTokenInput('')
      await onRefresh()
      message.success(t('integrations.connectSuccess'))
    } catch {
      message.error(t('integrations.connectError'))
    } finally { setSaving(false) }
  }

  const handleDisconnect = async () => {
    setSaving(true)
    try {
      await integrationsApi.disconnect('github')
      await onRefresh()
      message.success(t('integrations.disconnectSuccess'))
    } finally { setSaving(false) }
  }

  if (!isAuthenticated) {
    return <Alert type="info" showIcon message={t('integrations.loginRequiredTitle')} description={t('integrations.loginRequiredDesc')} />
  }

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="large">
      <Card title={<Space><GithubOutlined /><Text strong>{t('integrations.githubTokenCard')}</Text></Space>} style={{ maxWidth: 680 }}>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          {githubConn ? (
            <Alert
              type="success"
              showIcon
              message={t('integrations.connectedAs', { user: githubConn.account_username ?? 'GitHub' })}
              action={<Button size="small" danger loading={saving} onClick={() => void handleDisconnect()}>{t('integrations.disconnect')}</Button>}
            />
          ) : (
            <Text type="secondary">{t('integrations.tokenHint')}</Text>
          )}
          <Space.Compact style={{ width: '100%' }}>
            <Input.Password value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="github_pat_... / ghp_..." />
            <Button type="primary" icon={<LinkOutlined />} loading={saving} onClick={() => void handleConnect()}>{t('integrations.connectBtn')}</Button>
          </Space.Compact>
        </Space>
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <AwsS3ConnectionCard connection={s3Conn} onRefresh={onRefresh} />
        </Col>
        <Col xs={24} lg={12}>
          <CloudinaryConnectionCard connection={cloudinaryConn} onRefresh={onRefresh} />
        </Col>
      </Row>
    </Space>
  )
}
