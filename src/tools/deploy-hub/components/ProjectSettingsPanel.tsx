import React, { useState } from 'react'
import { Button, Card, Descriptions, Empty, Skeleton, Space, Tag, Typography } from 'antd'
import {
  BranchesOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  EditOutlined,
  GlobalOutlined,
  LinkOutlined,
  LockOutlined,
  SettingOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { DeployProjectSettings, DeployProvider } from '../types/deploy'
import { EditProjectSettingsModal } from './EditProjectSettingsModal'

const { Text, Link } = Typography

interface ProjectSettingsPanelProps {
  settings: DeployProjectSettings | null
  loading: boolean
  provider?: DeployProvider
  projectId?: string
  onReload?: () => Promise<void>
}

export const ProjectSettingsPanel: React.FC<ProjectSettingsPanelProps> = ({
  settings,
  loading,
  provider,
  projectId,
  onReload,
}) => {
  const { t } = useTranslation()
  const [editOpen, setEditOpen] = useState(false)

  if (loading && !settings) {
    return <Card size="small"><Skeleton active paragraph={{ rows: 6 }} /></Card>
  }
  if (!settings) {
    return <Card size="small"><Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('deployHub.settingsEmpty')} /></Card>
  }

  const dash = '—'
  const formatDate = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : dash)
  const mono = (val: string | null) => (val ? <Text code>{val}</Text> : <Text type="secondary">{dash}</Text>)
  const canEdit = provider === 'vercel' && Boolean(projectId && onReload)

  return (
    <Space orientation="vertical" size="middle" className="w-full">
      <Card
        size="small"
        title={<Space size={6}><SettingOutlined /><span>{t('deployHub.buildConfigTitle')}</span></Space>}
        extra={canEdit && (
          <Button size="small" icon={<EditOutlined />} onClick={() => setEditOpen(true)}>
            {t('deployHub.editSettings.openBtn')}
          </Button>
        )}
      >
        <Descriptions size="small" column={{ xs: 1, sm: 2 }} bordered>
          <Descriptions.Item label={t('deployHub.settingProjectName')}><Text strong>{settings.name}</Text></Descriptions.Item>
          <Descriptions.Item label={t('deployHub.settingFramework')}>
            {settings.framework ? <Tag color="blue" style={{ marginInlineEnd: 0 }}>{settings.framework}</Tag> : dash}
          </Descriptions.Item>
          <Descriptions.Item label={t('deployHub.settingBuildCmd')}>{mono(settings.build_command)}</Descriptions.Item>
          <Descriptions.Item label={t('deployHub.settingInstallCmd')}>{mono(settings.install_command)}</Descriptions.Item>
          <Descriptions.Item label={t('deployHub.settingOutputDir')}>{mono(settings.output_directory)}</Descriptions.Item>
          <Descriptions.Item label={t('deployHub.settingRootDir')}>{mono(settings.root_directory)}</Descriptions.Item>
          <Descriptions.Item label={t('deployHub.settingNodeVersion')}>
            {settings.node_version ? <Tag style={{ marginInlineEnd: 0 }}>{settings.node_version}</Tag> : dash}
          </Descriptions.Item>
          <Descriptions.Item label={t('deployHub.settingBranch')}>
            {settings.production_branch ? (
              <Tag icon={<BranchesOutlined />} color="purple" style={{ marginInlineEnd: 0 }}>{settings.production_branch}</Tag>
            ) : dash}
          </Descriptions.Item>
          <Descriptions.Item label={t('deployHub.settingRepo')}>{settings.repo ? <Text code>{settings.repo}</Text> : dash}</Descriptions.Item>
          <Descriptions.Item label={t('deployHub.settingUpdatedAt')}><Text className="text-xs">{formatDate(settings.updated_at)}</Text></Descriptions.Item>
        </Descriptions>
      </Card>

      <Card size="small" title={<Space size={6}><GlobalOutlined /><span>{t('deployHub.domainsTitle', { count: settings.domains.length })}</span></Space>}>
        {settings.domains.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('deployHub.noDomains')} />
        ) : (
          <div className="flex flex-col gap-2">
            {settings.domains.map((domain) => (
              <div
                key={`${domain.type}-${domain.name}`}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 p-2.5 rounded border border-black/10 dark:border-white/10"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <LinkOutlined className="opacity-60 shrink-0" />
                  <Link href={`https://${domain.name}`} target="_blank" rel="noreferrer" className="font-mono text-xs sm:text-sm truncate">
                    {domain.name}
                  </Link>
                </div>
                <Space size={6} wrap>
                  <Tag style={{ marginInlineEnd: 0 }}>{domain.type}</Tag>
                  <Tag icon={domain.verified ? <CheckCircleOutlined /> : <CloseCircleOutlined />} color={domain.verified ? 'success' : 'warning'} style={{ marginInlineEnd: 0 }}>
                    {domain.verified ? t('deployHub.domainVerified') : t('deployHub.domainPending')}
                  </Tag>
                  {domain.ssl !== null && (
                    <Tag icon={<LockOutlined />} color={domain.ssl ? 'blue' : 'default'} style={{ marginInlineEnd: 0 }}>
                      {domain.ssl ? 'SSL' : 'No SSL'}
                    </Tag>
                  )}
                  {domain.redirect && <Tag color="cyan" style={{ marginInlineEnd: 0 }}>→ {domain.redirect}</Tag>}
                </Space>
              </div>
            ))}
          </div>
        )}
      </Card>

      {canEdit && projectId && onReload && (
        <EditProjectSettingsModal
          open={editOpen}
          provider={provider}
          projectId={projectId}
          settings={settings}
          onClose={() => setEditOpen(false)}
          onSaved={onReload}
        />
      )}
    </Space>
  )
}
