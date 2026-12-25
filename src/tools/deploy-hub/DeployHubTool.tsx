import React, { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button, Card, Segmented, Select, Space, Tag } from 'antd'
import { LinkOutlined, PlusOutlined, ReloadOutlined, RocketOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { AuthRequiredAlert } from '@/core/components/common/AuthRequiredAlert'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { useAppDispatch } from '@/core/store/hooks'
import { DeployConnectionsPanel } from './components/DeployConnectionsPanel'
import { DeploymentsPanel } from './components/DeploymentsPanel'
import { DeployRepoModal } from './components/DeployRepoModal'
import { EnvVarsPanel } from './components/EnvVarsPanel'
import { ProjectSettingsPanel } from './components/ProjectSettingsPanel'
import { UsagePlanCard } from './components/UsagePlanCard'
import { useDeployHub } from './hooks/useDeployHub'
import { fetchDeployProjects } from './store/deployHubThunks'
import type { DeployProvider } from './types/deploy'

export const DeployHubTool: React.FC = () => {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const dispatch = useAppDispatch()
  const hub = useDeployHub()
  const [deployModalOpen, setDeployModalOpen] = useState(false)

  const activeView = pathname === '/deploy-hub/env' ? 'env'
    : pathname === '/deploy-hub/settings' ? 'settings'
      : pathname === '/deploy-hub/connections' ? 'connections' : 'deployments'

  const isConnected = Boolean(hub.user && hub.activeConnection)

  return (
    <div className="tool-container">
      <ToolHeader
        title={t('toolMeta.deploy-hub.title')}
        description={t('toolMeta.deploy-hub.desc')}
        sectionLabel={t(`submenus.deploy-hub.${activeView}`)}
        extra={
          hub.activeConnection ? (
            <Tag color="green" className="!me-0">
              <RocketOutlined /> {hub.activeConnection.account_username ?? hub.provider}
            </Tag>
          ) : undefined
        }
      />

      {activeView === 'connections' ? (
        <DeployConnectionsPanel
          isAuthenticated={Boolean(hub.user)}
          connections={hub.connections}
          onRefresh={hub.refreshConnections}
        />
      ) : (
        <Space orientation="vertical" size="middle" className="w-full mt-3">
          <Card size="small" className="config-card">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="overflow-x-auto max-w-full">
                <Segmented
                  value={hub.provider}
                  onChange={(v) => hub.setProvider(v as DeployProvider)}
                  options={[
                    { label: 'Vercel', value: 'vercel' },
                    { label: 'Netlify', value: 'netlify' },
                    { label: 'Cloudflare Pages', value: 'cloudflare_pages' },
                  ]}
                />
              </div>
              {isConnected && (
                <Space wrap className="w-full sm:w-auto">
                  <Select
                    showSearch
                    className="w-full sm:w-64"
                    style={{ minWidth: 200 }}
                    loading={hub.projectsLoading}
                    value={hub.selectedProject || undefined}
                    onChange={hub.setSelectedProject}
                    placeholder={t('deployHub.selectProject')}
                    options={hub.projects.map((p) => ({ value: p.id, label: p.name }))}
                  />
                  <Button
                    icon={<ReloadOutlined />}
                    loading={hub.loading}
                    disabled={!hub.selectedProject}
                    onClick={() => void hub.reloadProjectData()}
                  >
                    {t('deployHub.refreshBtn')}
                  </Button>
                  {hub.provider === 'vercel' && (
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => setDeployModalOpen(true)}>
                      {t('deployHub.deployRepo.openBtn')}
                    </Button>
                  )}
                </Space>
              )}
            </div>
          </Card>

          {!isConnected ? (
            <AuthRequiredAlert
              type="warning"
              title={hub.user ? t('deployHub.connectRequiredTitle') : t('deployHub.loginRequiredTitle')}
              description={hub.user ? t('deployHub.connectRequiredDesc') : t('deployHub.loginRequiredDesc')}
              action={
                <Button type="primary" size="small" icon={<LinkOutlined />} onClick={() => void navigate(hub.user ? '/deploy-hub/connections' : '/login')}>
                  {hub.user ? t('deployHub.goToConnections') : t('auth.signIn')}
                </Button>
              }
            />
          ) : (
            <>
              <UsagePlanCard usage={hub.usage} />
              {activeView === 'env' ? (
                <EnvVarsPanel envVars={hub.envVars} loading={hub.loading} provider={hub.provider} projectId={hub.selectedProject} onReload={hub.reloadProjectData} />
              ) : activeView === 'settings' ? (
                <ProjectSettingsPanel settings={hub.projectSettings} loading={hub.loading} provider={hub.provider} projectId={hub.selectedProject} onReload={hub.reloadProjectData} />
              ) : (
                <DeploymentsPanel
                  provider={hub.provider}
                  projectId={hub.selectedProject}
                  deployments={hub.deployments}
                  loading={hub.loading}
                  hasMore={hub.hasMore}
                  loadingMore={hub.loadingMore}
                  targetFilter={hub.targetFilter}
                  statusFilter={hub.statusFilter}
                  onFilterChange={hub.applyFilters}
                  onReload={hub.reloadProjectData}
                  onLoadMore={hub.loadMoreDeployments}
                  onRemoved={hub.removeDeployments}
                />
              )}
            </>
          )}
        </Space>
      )}
      <DeployRepoModal
        open={deployModalOpen}
        onClose={() => setDeployModalOpen(false)}
        onDeployed={async (res) => {
          await dispatch(fetchDeployProjects('vercel'))
          hub.setSelectedProject(res.project_id)
          if (pathname !== '/deploy-hub') void navigate('/deploy-hub')
        }}
      />
    </div>
  )
}
