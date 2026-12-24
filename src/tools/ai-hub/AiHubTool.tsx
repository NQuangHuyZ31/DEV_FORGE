import React, { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { AuthRequiredAlert } from '@/core/components/common/AuthRequiredAlert'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import { useAuth } from '@/core/hooks/useAuth'
import { useAppDispatch } from '@/core/store/hooks'
import { AiSettingsPanel } from './components/AiSettingsPanel'
import { fetchAiDataThunk } from './store/aiThunks'

export const AiHubTool: React.FC = () => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const dispatch = useAppDispatch()

  useEffect(() => {
    if (user) void dispatch(fetchAiDataThunk())
  }, [user, dispatch])

  return (
    <div className="space-y-4">
      <ToolHeader title={t('toolMeta.ai-hub.title')} description={t('toolMeta.ai-hub.desc')} />
      {!user ? <AuthRequiredAlert title={t('toolMeta.ai-hub.title')} /> : <AiSettingsPanel />}
    </div>
  )
}
