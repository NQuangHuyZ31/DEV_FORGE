import React from 'react'
import { useTranslation } from 'react-i18next'
import type { KeyValuePair } from '@/core/types/http'
import { KeyValueEditor } from './KeyValueEditor'

interface HeadersTabProps {
  headers: KeyValuePair[]
  onHeadersChange: (headers: KeyValuePair[]) => void
}

export const HeadersTab: React.FC<HeadersTabProps> = ({ headers, onHeadersChange }) => {
  const { t } = useTranslation()
  return (
    <KeyValueEditor
      items={headers}
      onChange={onHeadersChange}
      description={t('apiClient.headersDesc')}
      addLabel={t('apiClient.addHeader')}
      emptyText={t('apiClient.noHeaders')}
      keyPlaceholder={t('apiClient.headerNamePlaceholder')}
      valuePlaceholder={t('apiClient.headerValuePlaceholder')}
    />
  )
}
