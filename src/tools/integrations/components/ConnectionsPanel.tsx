import React, { useState } from 'react'
import { Alert, Button, Card, Input, Space, Typography, message } from 'antd'
import { GithubOutlined, LinkOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { KeyGuideTooltip } from '@/core/components/common/KeyGuideTooltip'
import { integrationsApi } from '../services/integrationsApi'
import type { IntegrationConnection } from '../types/integration'

const { Text } = Typography

export interface ConnectionsPanelProps {
  isAuthenticated: boolean
  connection: IntegrationConnection | null
  onRefresh: () => Promise<void>
}

export const ConnectionsPanel: React.FC<ConnectionsPanelProps> = ({
  isAuthenticated,
  connection,
  onRefresh,
}) => {
  const { t } = useTranslation()
  const [tokenInput, setTokenInput] = useState('')
  const [saving, setSaving] = useState(false)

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
    <Card
      title={
        <Space>
          <GithubOutlined />
          <Text strong>{t('integrations.githubTokenCard')}</Text>
          <KeyGuideTooltip
            title={t('integrations.githubTokenTooltip')}
            url="https://github.com/settings/tokens"
            ariaLabel="GitHub token guide"
          />
        </Space>
      }
      style={{ maxWidth: 640 }}
    >
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        {connection ? (
          <Alert
            type="success"
            showIcon
            message={t('integrations.connectedAs', { user: connection.account_username ?? 'GitHub' })}
            action={<Button size="small" danger loading={saving} onClick={() => void handleDisconnect()}>{t('integrations.disconnect')}</Button>}
          />
        ) : (
          <Text type="secondary">{t('integrations.tokenHint')}</Text>
        )}
        <Space.Compact style={{ width: '100%' }}>
          <Input.Password
            name="github-pat-token"
            autoComplete="new-password"
            data-lpignore="true"
            data-1p-ignore="true"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="github_pat_... / ghp_..."
          />
          <Button type="primary" icon={<LinkOutlined />} loading={saving} onClick={() => void handleConnect()}>{t('integrations.connectBtn')}</Button>
        </Space.Compact>
      </Space>
    </Card>
  )
}
