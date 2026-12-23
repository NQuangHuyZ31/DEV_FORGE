import React from 'react'
import { useLocation } from 'react-router-dom'
import { Tag } from 'antd'
import { BellOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { SentryPanel } from './components/SentryPanel'
import { UptimePanel } from './components/UptimePanel'
import { WebhooksPanel } from './components/WebhooksPanel'

export const OpsHubTool: React.FC = () => {
  const { pathname } = useLocation()
  const { t } = useTranslation()

  const activeView = pathname === '/ops-hub/sentry'
    ? 'sentry'
    : pathname === '/ops-hub/webhooks'
      ? 'webhooks'
      : 'uptime'

  return (
    <div className="tool-container">
      <ToolHeader
        title={t('toolMeta.ops-hub.title')}
        description={t('toolMeta.ops-hub.desc')}
        extra={
          <Tag color="blue" icon={<BellOutlined />} style={{ marginInlineEnd: 0 }}>
            {t(`submenus.ops-hub.${activeView}`)}
          </Tag>
        }
      />

      <div className="mt-3">
        {activeView === 'sentry' ? <SentryPanel /> : activeView === 'webhooks' ? <WebhooksPanel /> : <UptimePanel />}
      </div>
    </div>
  )
}
