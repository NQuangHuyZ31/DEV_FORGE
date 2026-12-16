import React from 'react'
import { Tag } from 'antd'
import { useLocation } from 'react-router-dom'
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
  const activeView = resolveSubView(pathname)

  return (
    <div className="tool-container">
      <ToolHeader
        title="Linux, Cron & SSH Suite"
        description="Build and parse Cron schedules, calculate Linux chmod permissions, explain CLI commands, and generate WebCrypto SSH keypairs."
        extra={<Tag color="cyan" style={{ alignSelf: 'center', marginInlineEnd: 0 }}>{VIEW_LABELS[activeView]}</Tag>}
      />

      {activeView === 'cron' && <CronPanel />}
      {activeView === 'chmod' && <LinuxChmodPanel />}
      {activeView === 'ssh' && <SshKeyPanel />}
    </div>
  )
}
