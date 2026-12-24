import React, { useEffect } from 'react'
import { Tabs } from 'antd'
import { RobotOutlined, SettingOutlined } from '@ant-design/icons'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AuthRequiredAlert } from '@/core/components/common/AuthRequiredAlert'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { useAuth } from '@/core/hooks/useAuth'
import { useAppDispatch } from '@/core/store/hooks'
import { AiPlaygroundPanel } from './components/AiPlaygroundPanel'
import { AiSettingsPanel } from './components/AiSettingsPanel'
import { fetchAiDataThunk } from './store/aiThunks'

export const AiHubTool: React.FC = () => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const dispatch = useAppDispatch()
  const location = useLocation()
  const navigate = useNavigate()

  const activeKey = location.pathname.endsWith('/settings') ? 'settings' : 'playground'

  useEffect(() => {
    if (user) void dispatch(fetchAiDataThunk())
  }, [user, dispatch])

  return (
    <div className="space-y-4">
      <ToolHeader title={t('toolMeta.ai-hub.title')} description={t('toolMeta.ai-hub.desc')} />
      {!user ? (
        <AuthRequiredAlert title={t('toolMeta.ai-hub.title')} />
      ) : (
        <Tabs
          activeKey={activeKey}
          onChange={(k) => void navigate(k === 'settings' ? '/ai-hub/settings' : '/ai-hub')}
          items={[
            { key: 'playground', label: <span><RobotOutlined /> {t('submenus.ai-hub.playground')}</span>, children: <AiPlaygroundPanel /> },
            { key: 'settings', label: <span><SettingOutlined /> {t('submenus.ai-hub.settings')}</span>, children: <AiSettingsPanel /> },
          ]}
        />
      )}
    </div>
  )
}
