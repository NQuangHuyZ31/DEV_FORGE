import React from 'react'
import { Tag } from 'antd'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { CronPanel } from './components/CronPanel'
import { LinuxChmodPanel } from './components/LinuxChmodPanel'
import { SshKeyPanel } from './components/SshKeyPanel'

type DevOpsSubView = 'cron' | 'chmod' | 'ssh'

function resolveSubView(pathname: string): DevOpsSubView {
  if (pathname.endsWith('/chmod')) return 'chmod'
  if (pathname.endsWith('/ssh')) return 'ssh'
  return 'cron'
}

const VIEW_LABELS: Record<DevOpsSubView, string> = {
  cron: 'Cron & Crontab',
  chmod: 'Linux chmod & Explainer',
  ssh: 'SSH Key & Config',
}

export const DevOpsCliTool: React.FC = () => {
  const { pathname } = useLocation()
  const { t } = useTranslation()
  const activeView = resolveSubView(pathname)

  return (
    <div className="tool-container">
      <ToolHeader
        title={t('toolMeta.devops-cli.title')}
        description={t('toolMeta.devops-cli.desc')}
        extra={<Tag color="cyan" style={{ alignSelf: 'center', marginInlineEnd: 0 }}>{t(`submenus.devops-cli.${activeView}`, { defaultValue: VIEW_LABELS[activeView] })}</Tag>}
      />

      {activeView === 'cron' && <CronPanel />}
      {activeView === 'chmod' && <LinuxChmodPanel />}
      {activeView === 'ssh' && <SshKeyPanel />}
    </div>
  )
}
