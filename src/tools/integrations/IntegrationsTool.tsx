import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Alert, Button, Card, Input, Select, Space, Tag } from 'antd'
import { GithubOutlined, LinkOutlined, ReloadOutlined, SyncOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { ConnectionsPanel } from './components/ConnectionsPanel'
import { BranchesCommitsPanel } from './providers/github/components/BranchesCommitsPanel'
import { PullsActionsPanel } from './providers/github/components/PullsActionsPanel'
import { useGitHubCockpit } from './providers/github/useGitHubCockpit'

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

  const isConnected = Boolean(cockpit.user && cockpit.connection)

  const handleSelectRepo = (slug: string) => {
    cockpit.setRepoInput(slug)
    void cockpit.loadRepository(slug)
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

      {activeView === 'connections' ? (
        <ConnectionsPanel
          isAuthenticated={Boolean(cockpit.user)}
          connection={cockpit.connection}
          onRefresh={cockpit.refreshStatus}
        />
      ) : !isConnected ? (
        <Alert
          type="warning"
          showIcon
          style={{ marginTop: 14 }}
          message={cockpit.user ? t('integrations.connectRequiredTitle') : t('integrations.loginRequiredTitle')}
          description={cockpit.user ? t('integrations.connectRequiredDesc') : t('integrations.loginRequiredDesc')}
          action={
            <Button type="primary" size="small" icon={<LinkOutlined />} onClick={() => void navigate(cockpit.user ? '/integrations/connections' : '/login')}>
              {cockpit.user ? t('integrations.goToConnections') : t('auth.signIn')}
            </Button>
          }
        />
      ) : (
        <>
          <Card className="config-card" style={{ margin: '14px 0' }}>
            <Space wrap style={{ width: '100%', justifyContent: 'space-between' }}>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <Select
                  showSearch
                  className="w-full sm:w-[300px]"
                  loading={cockpit.reposLoading}
                  placeholder={t('integrations.selectRepoPlaceholder')}
                  value={cockpit.repoInput || undefined}
                  onChange={handleSelectRepo}
                  filterOption={(input, option) => (option?.value ?? '').toLowerCase().includes(input.toLowerCase())}
                  options={cockpit.userRepos.map((r) => ({
                    value: r.full_name,
                    label: `${r.full_name} (${r.private ? 'Private' : 'Public'})`,
                  }))}
                />
                <Input
                  className="w-full sm:w-[220px]"
                  prefix={<GithubOutlined />}
                  value={cockpit.repoInput}
                  onChange={(e) => cockpit.setRepoInput(e.target.value)}
                  onPressEnter={() => void cockpit.loadRepository()}
                  placeholder="owner/repo"
                />
                <Button type="primary" icon={<ReloadOutlined />} loading={cockpit.loading} onClick={() => void cockpit.loadRepository()}>
                  {t('integrations.loadRepoBtn')}
                </Button>
              </div>
              <Button icon={<SyncOutlined spin={cockpit.reposLoading} />} onClick={() => void cockpit.loadUserRepos()}>
                {t('integrations.refreshRepos')}
              </Button>
            </Space>
          </Card>

          {cockpit.error && <Alert type="error" showIcon message={cockpit.error} style={{ marginBottom: 14 }} />}

          {activeView === 'pulls' ? (
            <PullsActionsPanel
              pulls={cockpit.pulls}
              runs={cockpit.runs}
              hasMorePulls={cockpit.hasMorePulls}
              loadingMorePulls={cockpit.loadingMorePulls}
              loading={cockpit.loading}
              onLoadMorePulls={() => void cockpit.loadMorePulls()}
            />
          ) : (
            <BranchesCommitsPanel
              repoSlug={cockpit.repoInput}
              repoInfo={cockpit.repoInfo}
              branches={cockpit.branches}
              activeBranch={cockpit.activeBranch}
              commits={cockpit.commits}
              perPage={cockpit.commitPerPage}
              hasMore={cockpit.hasMoreCommits}
              loadingMore={cockpit.loadingMore}
              loading={cockpit.loading}
              onSelectBranch={(b) => void cockpit.loadCommitsForBranch(cockpit.repoInput, b)}
              onPerPageChange={(n) => void cockpit.loadCommitsForBranch(cockpit.repoInput, cockpit.activeBranch, n)}
              onLoadMore={() => void cockpit.loadMoreCommits()}
            />
          )}
        </>
      )}
    </div>
  )
}
