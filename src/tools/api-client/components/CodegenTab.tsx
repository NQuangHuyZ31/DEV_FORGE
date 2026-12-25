import React, { useMemo, useState } from 'react'
import { Segmented, Space, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import type { HttpRequest } from '@/core/types/http'
import type { RequestCodeLang } from '../types/apiClient'
import { generateRequestSnippet } from '../utils/curlParser'

const { Text } = Typography

export interface CodegenTabProps {
  request: HttpRequest
}

export const CodegenTab: React.FC<CodegenTabProps> = ({ request }) => {
  const { t } = useTranslation()
  const [lang, setLang] = useState<RequestCodeLang>('curl')
  const snippet = useMemo(() => generateRequestSnippet(lang, request), [lang, request])

  return (
    <Space orientation="vertical" style={{ width: '100%' }} size="middle">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="max-w-full overflow-x-auto">
          <Segmented
            value={lang}
            onChange={(val) => setLang(val as RequestCodeLang)}
            options={[
              { label: 'cURL', value: 'curl' },
              { label: 'Fetch', value: 'fetch' },
              { label: 'Axios', value: 'axios' },
              { label: 'PHP (Laravel)', value: 'php' },
            ]}
          />
        </div>
        <CopyButton text={snippet} size="small" label={t('apiClient.copySnippet')} />
      </div>
      {!request.url.trim() ? (
        <Text type="secondary">{t('apiClient.enterUrlForCode')}</Text>
      ) : (
        <pre className="monospace-editor p-3 rounded border border-black/10 dark:border-white/10 overflow-x-auto text-xs m-0">
          {snippet}
        </pre>
      )}
    </Space>
  )
}
