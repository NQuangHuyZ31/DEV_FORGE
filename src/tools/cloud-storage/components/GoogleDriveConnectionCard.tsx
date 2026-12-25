import React, { useState } from 'react'
import { Col, Input, Row, message } from 'antd'
import { GoogleOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { ProviderConnectionCard } from '@/core/components/common/ProviderConnectionCard'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { cloudConnectionsApi } from '../services/cloudConnectionsApi'
import type { CloudConnection } from '../types'

export interface GoogleDriveConnectionCardProps {
  connection: CloudConnection | null
  onRefresh: () => Promise<void>
}

export const GoogleDriveConnectionCard: React.FC<GoogleDriveConnectionCardProps> = ({ connection, onRefresh }) => {
  const { t } = useTranslation()
  const meta = (connection?.metadata ?? {}) as Record<string, string>
  const [clientId, setClientId] = useState('')
  const [clientSecret, setClientSecret] = useState('')
  const [refreshToken, setRefreshToken] = useState('')
  const [rootFolderId, setRootFolderId] = useState(meta.root_folder_id ?? 'root')
  const [saving, setSaving] = useState(false)

  const handleConnect = async () => {
    if (!clientId.trim() || !clientSecret.trim() || !refreshToken.trim()) {
      message.warning(t('cloudExplorer.gdriveMissingFields'))
      return
    }
    setSaving(true)
    try {
      await cloudConnectionsApi.connect('google_drive', {
        credentials: {
          client_id: clientId.trim(),
          client_secret: clientSecret.trim(),
          refresh_token: refreshToken.trim(),
        },
        config: {
          root_folder_id: rootFolderId.trim() || 'root',
        },
      })
      setClientId('')
      setClientSecret('')
      setRefreshToken('')
      await onRefresh()
      message.success(t('cloudExplorer.gdriveConnectSuccess'))
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('cloudExplorer.gdriveConnectError')))
    } finally {
      setSaving(false)
    }
  }

  const handleDisconnect = async () => {
    setSaving(true)
    try {
      await cloudConnectionsApi.disconnect('google_drive')
      await onRefresh()
      message.success(t('cloudExplorer.gdriveDisconnectSuccess'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <ProviderConnectionCard
      title={t('cloudExplorer.gdriveCardTitle')}
      icon={<GoogleOutlined />}
      connected={Boolean(connection)}
      connectedLabel={t('cloudExplorer.gdriveConnectedAs', { account: connection?.account_username ?? 'Google Drive' })}
      disconnectLabel={t('integrations.disconnect')}
      connectLabel={t('cloudExplorer.gdriveConnectBtn')}
      connecting={saving}
      disconnecting={saving}
      hint={!connection ? t('cloudExplorer.gdriveConnectHint') : undefined}
      keyGuide={{
        title: `${t('cloudExplorer.gdriveGuide1')} ${t('cloudExplorer.gdriveGuide2')} ${t('cloudExplorer.gdriveGuide3')}`,
        url: 'https://developers.google.com/oauthplayground/',
        ariaLabel: 'Google Drive OAuth guide',
      }}
      onConnect={() => void handleConnect()}
      onDisconnect={() => void handleDisconnect()}
    >
      <Row gutter={[10, 10]}>
        <Col xs={24} sm={12}>
          <Input
            placeholder="OAuth Client ID"
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            autoComplete="off"
          />
        </Col>
        <Col xs={24} sm={12}>
          <Input.Password
            placeholder="OAuth Client Secret"
            value={clientSecret}
            onChange={(e) => setClientSecret(e.target.value)}
            autoComplete="new-password"
          />
        </Col>
        <Col xs={24} sm={14}>
          <Input.Password
            placeholder="OAuth Refresh Token"
            value={refreshToken}
            onChange={(e) => setRefreshToken(e.target.value)}
            autoComplete="new-password"
          />
        </Col>
        <Col xs={24} sm={10}>
          <Input
            placeholder={t('cloudExplorer.gdriveRootFolderPlaceholder')}
            value={rootFolderId}
            onChange={(e) => setRootFolderId(e.target.value)}
          />
        </Col>
      </Row>
    </ProviderConnectionCard>
  )
}
