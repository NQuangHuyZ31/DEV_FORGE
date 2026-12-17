import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Alert, Button, Card, Input, Select, Space, Tag } from 'antd'
import { GithubOutlined, PushpinOutlined, ReloadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { ConnectionsPanel } from './components/ConnectionsPanel'
import { BranchesCommitsPanel } from './providers/github/components/BranchesCommitsPanel'
import { PullsActionsPanel } from './providers/github/components/PullsActionsPanel'
import { useGitHubCockpit } from './providers/github/useGitHubCockpit'
import { integrationsApi } from './services/integrationsApi'

export const IntegrationsTool: React.FC = () => {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const cockpit = useGitHubCockpit()

  const activeView = pathname === '/integrations/pulls'
    ? 'pulls'
    : pathname === '/integrations/connections'
      ? 'connections'
      : 'branches'

  const handleSelectPinned = (slug: string) => {
    cockpit.setRepoInput(slug)
    void cockpit.loadRepository(slug)
    void navigate('/integrations')
  }

  return (
    <div className="tool-container">
      <ToolHeader
        title={t('toolMeta.integrations.title')}
        description={t('toolMeta.integrations.desc')}
        extra={
          <Space>
            <Tag color="blue" style={{ marginInlineEnd: 0 }}>{t(`submenus.integrations.${activeView}`)}</Tag>
            {cockpit.connection && <Tag color="green" style={{ marginInlineEnd: 0 }}><GithubOutlined /> @{cockpit.connection.account_username}</Tag>}
          </Space>
        }
      />

      {activeView !== 'connections' && (
        <Card className="config-card" style={{ margin: '14px 0' }}>
          <Space wrap style={{ width: '100%', justifyContent: 'space-between' }}>
            <Space wrap>
              {cockpit.pinnedRepos.length > 0 && (
                <Select
                  style={{ width: 220 }}
                  placeholder={t('integrations.pinnedPlaceholder')}
                  value={cockpit.repoInput}
                  onChange={handleSelectPinned}
                  options={cockpit.pinnedRepos.map((r) => ({ value: r.resource_key, label: r.resource_key }))}
                />
              )}
              <Input
                style={{ width: 280 }}
                prefix={<GithubOutlined />}
                value={cockpit.repoInput}
                onChange={(e) => cockpit.setRepoInput(e.target.value)}
                onPressEnter={() => void cockpit.loadRepository()}
                placeholder="owner/repo"
              />
              <Button type="primary" icon={<ReloadOutlined />} loading={cockpit.loading} onClick={() => void cockpit.loadRepository()}>
                {t('integrations.loadRepoBtn')}
              </Button>
            </Space>
            {cockpit.user && (
              <Button icon={<PushpinOutlined />} onClick={() => void integrationsApi.pinResource('github', cockpit.repoInput).then(cockpit.refreshStatus)}>
                {t('integrations.pinBtn')}
              </Button>
            )}
          </Space>
        </Card>
      )}

      {cockpit.error && <Alert type="error" showIcon message={cockpit.error} style={{ marginBottom: 14 }} />}

      {activeView === 'connections' ? (
        <ConnectionsPanel
          isAuthenticated={Boolean(cockpit.user)}
          connection={cockpit.connection}
          pinnedRepos={cockpit.pinnedRepos}
          onRefresh={cockpit.refreshStatus}
          onSelectRepo={handleSelectPinned}
        />
      ) : activeView === 'pulls' ? (
        <PullsActionsPanel pulls={cockpit.pulls} runs={cockpit.runs} loading={cockpit.loading} />
      ) : (
        <BranchesCommitsPanel
          repoSlug={cockpit.repoInput}
          repoInfo={cockpit.repoInfo}
          branches={cockpit.branches}
          activeBranch={cockpit.activeBranch}
          commits={cockpit.commits}
          loading={cockpit.loading}
          onSelectBranch={(b) => void cockpit.loadCommitsForBranch(cockpit.repoInput, b)}
        />
      )}
    </div>
  )
}
