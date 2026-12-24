import React from 'react'
import { Tabs } from 'antd'
import { BugOutlined, SendOutlined } from '@ant-design/icons'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AuthRequiredAlert } from '@/core/components/common/AuthRequiredAlert'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { useAuth } from '@/core/hooks/useAuth'
import { HmacSenderPanel } from './components/HmacSenderPanel'
import { InspectorPanel } from './components/InspectorPanel'

export const WebhookStudioTool: React.FC = () => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const activeKey = location.pathname.endsWith('/sender') ? 'sender' : 'inspector'

  return (
    <div className="space-y-4">
      <ToolHeader
        title={t('toolMeta.webhook-studio.title')}
        description={t('toolMeta.webhook-studio.desc')}
      />
      <Tabs
        activeKey={activeKey}
        onChange={(k) => void navigate(k === 'sender' ? '/webhook-studio/sender' : '/webhook-studio')}
        items={[
          {
            key: 'inspector',
            label: <span><BugOutlined /> {t('webhookStudio.tabInspector')}</span>,
            children: user ? <InspectorPanel /> : <AuthRequiredAlert title={t('toolMeta.webhook-studio.title')} />,
          },
          {
            key: 'sender',
            label: <span><SendOutlined /> {t('webhookStudio.tabSender')}</span>,
            children: <HmacSenderPanel />,
          },
        ]}
      />
    </div>
  )
}
