import React from 'react'
import { List, Tabs, Tag, Typography, theme } from 'antd'
import { useTranslation } from 'react-i18next'
import type { HttpResponse } from '@/core/types/http'
import { formatHttpResponseBody } from '@/core/services/http/response-parser'
import { CodeEditor } from '@/core/components/common/CodeEditor'
import type { ApiAssertionResult } from '../types/apiClient'

const { Text } = Typography

interface ResponseBodyTabsProps {
  response: HttpResponse
  rawView: boolean
  assertionResults?: ApiAssertionResult[]
}

export const ResponseBodyTabs: React.FC<ResponseBodyTabsProps> = ({
  response,
  rawView,
  assertionResults = [],
}) => {
  const { t } = useTranslation()
  const { token } = theme.useToken()
  const formattedBody = formatHttpResponseBody(response, rawView)
  const isJsonLike = !rawView && (formattedBody.trim().startsWith('{') || formattedBody.trim().startsWith('['))
  const passedCount = assertionResults.filter((r) => r.passed).length

  return (
    <Tabs
      defaultActiveKey="body"
      items={[
        {
          key: 'body',
          label: t('apiClient.responseBodyTab'),
          children: (
            <CodeEditor
              value={formattedBody}
              readOnly
              language={isJsonLike ? 'json' : 'text'}
              enableJsonLint={false}
              height="340px"
            />
          ),
        },
        {
          key: 'headers',
          label: t('apiClient.headersTab', { count: Object.keys(response.headers).length }),
          children: (
            <div className="max-h-[350px] overflow-y-auto overflow-x-auto">
              <table className="w-full border-collapse text-[13px]" style={{ fontFamily: token.fontFamilyCode }}>
                <thead>
                  <tr className="text-left" style={{ borderBottom: `1px solid ${token.colorBorderSecondary}` }}>
                    <th className="px-3 py-2 w-[35%]">{t('apiClient.headerNameCol')}</th>
                    <th className="px-3 py-2">{t('apiClient.varValueCol')}</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(response.headers).map(([k, v]) => (
                    <tr key={k} style={{ borderBottom: `1px solid ${token.colorBorderSecondary}` }}>
                      <td className="px-3 py-1.5 font-semibold" style={{ color: token.colorPrimary }}>{k}</td>
                      <td className="px-3 py-1.5 break-all">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ),
        },
        ...(assertionResults.length > 0
          ? [
              {
                key: 'assertions',
                label: t('apiClient.assertionsTab', { passed: passedCount, total: assertionResults.length }),
                children: (
                  <List
                    size="small"
                    dataSource={assertionResults}
                    renderItem={(item) => (
                      <List.Item>
                        <div className="flex flex-wrap items-center gap-2">
                          <Tag color={item.passed ? 'success' : 'error'}>{item.passed ? 'PASS' : 'FAIL'}</Tag>
                          <Text strong>{item.label}</Text>
                          <Text type="secondary">{t('apiClient.actualLabel')} {item.actual}</Text>
                        </div>
                      </List.Item>
                    )}
                  />
                ),
              },
            ]
          : []),
      ]}
    />
  )
}
