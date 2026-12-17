import React from 'react'
import { useTranslation } from 'react-i18next'
import type { KeyValuePair } from '@/core/types/http'
import { KeyValueEditor } from './KeyValueEditor'

interface ParamsTabProps {
  params: KeyValuePair[]
  onParamsChange: (params: KeyValuePair[]) => void
}

export const ParamsTab: React.FC<ParamsTabProps> = ({ params, onParamsChange }) => {
  const { t } = useTranslation()
  return (
    <KeyValueEditor
      items={params}
      onChange={onParamsChange}
      description={t('apiClient.paramsDesc')}
      addLabel={t('apiClient.addParam')}
      emptyText={t('apiClient.noParams')}
      keyPlaceholder={t('apiClient.keyPlaceholder')}
      valuePlaceholder={t('apiClient.valuePlaceholder')}
    />
  )
}
