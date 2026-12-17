import React, { useState } from 'react'
import { Alert, Button, Card, Col, Input, List, Row, Space, Tag, Typography, message } from 'antd'
import { DeleteOutlined, GithubOutlined, LinkOutlined, PushpinOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { integrationsApi } from '../services/integrationsApi'
import type { IntegrationConnection, PinnedIntegrationResource } from '../types/integration'

const { Text } = Typography

export interface ConnectionsPanelProps {
  isAuthenticated: boolean
  connection: IntegrationConnection | null
  pinnedRepos: PinnedIntegrationResource[]
  onRefresh: () => Promise<void>
  onSelectRepo: (slug: string) => void
}

export const ConnectionsPanel: React.FC<ConnectionsPanelProps> = ({
  isAuthenticated,
  connection,
  pinnedRepos,
  onRefresh,
  onSelectRepo,
}) => {
  const { t } = useTranslation()
  const [tokenInput, setTokenInput] = useState('')
  const [pinSlug, setPinSlug] = useState('')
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

  const handlePin = async () => {
    if (!pinSlug.trim()) return
    setSaving(true)
    try {
      await integrationsApi.pinResource('github', pinSlug.trim())
      setPinSlug('')
      await onRefresh()
      message.success(t('integrations.pinSuccess'))
    } catch {
      message.error(t('integrations.pinError'))
    } finally { setSaving(false) }
  }

  if (!isAuthenticated) {
    return <Alert type="info" showIcon message={t('integrations.loginRequiredTitle')} description={t('integrations.loginRequiredDesc')} />
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={12}>
        <Card title={<Space><GithubOutlined /><Text strong>{t('integrations.githubTokenCard')}</Text></Space>}>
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
              <Input.Password value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="github_pat_... / ghp_..." />
              <Button type="primary" icon={<LinkOutlined />} loading={saving} onClick={() => void handleConnect()}>{t('integrations.connectBtn')}</Button>
            </Space.Compact>
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={12}>
        <Card title={<Space><PushpinOutlined /><Text strong>{t('integrations.pinnedReposTitle')}</Text></Space>}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Space.Compact style={{ width: '100%' }}>
              <Input value={pinSlug} onChange={(e) => setPinSlug(e.target.value)} placeholder="owner/repo (e.g. NQuangHuyZ31/DEV_FORGE)" onPressEnter={() => void handlePin()} />
              <Button type="primary" loading={saving} onClick={() => void handlePin()}>{t('integrations.pinBtn')}</Button>
            </Space.Compact>
            <List
              size="small"
              dataSource={pinnedRepos}
              locale={{ emptyText: t('integrations.noPinned') }}
              renderItem={(item) => (
                <List.Item
                  actions={[
                    <Button key="open" size="small" type="link" onClick={() => onSelectRepo(item.resource_key)}>{t('integrations.openRepo')}</Button>,
                    <Button key="del" size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => void integrationsApi.unpinResource(item.id).then(onRefresh)} />,
                  ]}
                >
                  <Space><Tag color="blue">{item.provider}</Tag><Text strong>{item.resource_key}</Text></Space>
                </List.Item>
              )}
            />
          </Space>
        </Card>
      </Col>
    </Row>
  )
}
