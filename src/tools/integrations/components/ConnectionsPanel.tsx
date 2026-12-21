import React, { useState } from 'react'
import { Input, message } from 'antd'
import { GithubOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { AuthRequiredAlert } from '@/core/components/common/AuthRequiredAlert'
import { ProviderConnectionCard } from '@/core/components/common/ProviderConnectionCard'
import { integrationsApi } from '../services/integrationsApi'
import type { IntegrationConnection } from '../types/integration'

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
    } finally {
      setSaving(false)
    }
  }

  const handleDisconnect = async () => {
    setSaving(true)
    try {
      await integrationsApi.disconnect('github')
      await onRefresh()
      message.success(t('integrations.disconnectSuccess'))
    } finally {
      setSaving(false)
    }
  }

  if (!isAuthenticated) {
    return (
      <AuthRequiredAlert
        title={t('integrations.loginRequiredTitle')}
        description={t('integrations.loginRequiredDesc')}
      />
    )
  }

  return (
    <div style={{ maxWidth: 640 }}>
      <ProviderConnectionCard
        title={t('integrations.githubTokenCard')}
        icon={<GithubOutlined />}
        connected={Boolean(connection)}
        connectedLabel={t('integrations.connectedAs', { user: connection?.account_username ?? 'GitHub' })}
        disconnectLabel={t('integrations.disconnect')}
        connectLabel={t('integrations.connectBtn')}
        connecting={saving}
        disconnecting={saving}
        hint={!connection ? t('integrations.tokenHint') : undefined}
        keyGuide={{
          title: t('integrations.githubTokenTooltip'),
          url: 'https://github.com/settings/tokens',
          ariaLabel: 'GitHub token guide',
        }}
        onConnect={() => void handleConnect()}
        onDisconnect={() => void handleDisconnect()}
      >
        <Input.Password
          name="github-pat-token"
          autoComplete="new-password"
          data-lpignore="true"
          data-1p-ignore="true"
          value={tokenInput}
          onChange={(e) => setTokenInput(e.target.value)}
          placeholder="github_pat_... / ghp_..."
        />
      </ProviderConnectionCard>
    </div>
  )
}
