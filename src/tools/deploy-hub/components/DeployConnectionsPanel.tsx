import React, { useState } from 'react'
import { Alert, Button, Card, Col, Input, Row, Space, Tag, Typography, message } from 'antd'
import { CloudServerOutlined, DisconnectOutlined, LinkOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { KeyGuideTooltip } from '@/core/components/common/KeyGuideTooltip'
import { deployApi } from '../services/deployApi'
import type { DeployConnection, DeployProvider } from '../types/deploy'

const { Text } = Typography

interface DeployConnectionsPanelProps {
  isAuthenticated: boolean
  connections: DeployConnection[]
  onRefresh: () => Promise<void>
}

const PROVIDERS: Array<{
  key: DeployProvider
  label: string
  hintKey: string
  tooltipKey: string
  tokenUrl: string
  extraTooltipKey?: string
  needsTeam?: boolean
  needsAccount?: boolean
}> = [
  {
    key: 'vercel',
    label: 'Vercel',
    hintKey: 'deployHub.vercelHint',
    tooltipKey: 'deployHub.vercelTooltip',
    tokenUrl: 'https://vercel.com/account/tokens',
    extraTooltipKey: 'deployHub.vercelTeamTooltip',
    needsTeam: true,
  },
  {
    key: 'netlify',
    label: 'Netlify',
    hintKey: 'deployHub.netlifyHint',
    tooltipKey: 'deployHub.netlifyTooltip',
    tokenUrl: 'https://app.netlify.com/user/applications#personal-access-tokens',
  },
  {
    key: 'cloudflare_pages',
    label: 'Cloudflare Pages',
    hintKey: 'deployHub.cloudflareHint',
    tooltipKey: 'deployHub.cloudflareTooltip',
    tokenUrl: 'https://dash.cloudflare.com/profile/api-tokens',
    extraTooltipKey: 'deployHub.cloudflareAccountTooltip',
    needsAccount: true,
  },
]

export const DeployConnectionsPanel: React.FC<DeployConnectionsPanelProps> = ({
  isAuthenticated,
  connections,
  onRefresh,
}) => {
  const { t } = useTranslation()
  const [tokens, setTokens] = useState<Record<string, string>>({})
  const [extras, setExtras] = useState<Record<string, string>>({})
  const [busyProvider, setBusyProvider] = useState<string | null>(null)

  if (!isAuthenticated) {
    return <Alert type="info" showIcon title={t('deployHub.loginRequiredTitle')} description={t('deployHub.loginRequiredDesc')} />
  }

  const handleConnect = async (provider: DeployProvider, needsTeam?: boolean, needsAccount?: boolean) => {
    const token = (tokens[provider] ?? '').trim()
    const extra = (extras[provider] ?? '').trim()
    if (!token) return
    if (needsAccount && !extra) {
      message.warning(t('deployHub.accountIdRequired'))
      return
    }
    setBusyProvider(provider)
    try {
      await deployApi.connect({
        provider,
        credentials: { token },
        config: {
          ...(needsTeam && extra ? { team_id: extra } : {}),
          ...(needsAccount && extra ? { account_id: extra } : {}),
        },
      })
      setTokens((prev) => ({ ...prev, [provider]: '' }))
      await onRefresh()
      message.success(t('deployHub.connectSuccess', { provider }))
    } catch {
      message.error(t('deployHub.connectError'))
    } finally {
      setBusyProvider(null)
    }
  }

  const handleDisconnect = async (provider: DeployProvider) => {
    setBusyProvider(provider)
    try {
      await deployApi.disconnect(provider)
      await onRefresh()
      message.success(t('deployHub.disconnectSuccess', { provider }))
    } finally {
      setBusyProvider(null)
    }
  }

  return (
    <Row gutter={[16, 16]}>
      {PROVIDERS.map((p) => {
        const conn = connections.find((c) => c.provider === p.key)
        const loading = busyProvider === p.key
        return (
          <Col xs={24} lg={8} key={p.key}>
            <Card
              title={
                <Space>
                  <CloudServerOutlined />
                  <Text strong>{p.label}</Text>
                  <KeyGuideTooltip title={t(p.tooltipKey)} url={p.tokenUrl} ariaLabel={`${p.label} token guide`} />
                </Space>
              }
              extra={conn ? <Tag color="green">{t('deployHub.connected')}</Tag> : <Tag>{t('deployHub.notConnected')}</Tag>}
            >
              <Space orientation="vertical" size="middle" className="w-full">
                {conn ? (
                  <Alert
                    type="success"
                    showIcon
                    title={conn.account_username ?? p.label}
                    action={
                      <Button size="small" danger icon={<DisconnectOutlined />} loading={loading} onClick={() => void handleDisconnect(p.key)}>
                        {t('integrations.disconnect')}
                      </Button>
                    }
                  />
                ) : (
                  <Text type="secondary" className="text-xs">{t(p.hintKey)}</Text>
                )}
                <Input.Password
                  name={`deploy-token-${p.key}`}
                  autoComplete="new-password"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  value={tokens[p.key] ?? ''}
                  onChange={(e) => setTokens((prev) => ({ ...prev, [p.key]: e.target.value }))}
                  placeholder={t('deployHub.tokenPlaceholder')}
                />
                {(p.needsTeam || p.needsAccount) && (
                  <Input
                    value={extras[p.key] ?? ''}
                    onChange={(e) => setExtras((prev) => ({ ...prev, [p.key]: e.target.value }))}
                    placeholder={p.needsAccount ? t('deployHub.accountIdPlaceholder') : t('deployHub.teamIdPlaceholder')}
                    suffix={p.extraTooltipKey ? <KeyGuideTooltip title={t(p.extraTooltipKey)} /> : undefined}
                  />
                )}
                <Button
                  type="primary"
                  icon={<LinkOutlined />}
                  loading={loading}
                  onClick={() => void handleConnect(p.key, p.needsTeam, p.needsAccount)}
                  block
                >
                  {conn ? t('deployHub.reconnectBtn') : t('integrations.connectBtn')}
                </Button>
              </Space>
            </Card>
          </Col>
        )
      })}
    </Row>
  )
}
