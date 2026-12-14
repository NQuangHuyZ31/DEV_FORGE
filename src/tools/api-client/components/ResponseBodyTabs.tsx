import React from 'react'
import { Space, Tabs, Tag, Typography, theme } from 'antd'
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

export const ResponseBodyTabs: React.FC<ResponseBodyTabsProps> = ({ response, rawView, assertionResults = [] }) => {
  const { token } = theme.useToken()
  const formattedBody = formatHttpResponseBody(response, rawView)
  const isJsonLike = !rawView && (formattedBody.trim().startsWith('{') || formattedBody.trim().startsWith('['))

  return (
    <Tabs
      defaultActiveKey="body"
      items={[
        {
          key: 'body',
          label: 'Response Body',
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
          label: `Headers (${Object.keys(response.headers).length})`,
          children: (
            <div className="max-h-[350px] overflow-y-auto overflow-x-auto">
              <table
                className="w-full border-collapse text-[13px]"
                style={{ fontFamily: token.fontFamilyCode }}
              >
                <thead>
                  <tr className="text-left" style={{ borderBottom: `1px solid ${token.colorBorderSecondary}` }}>
                    <th className="px-3 py-2 w-[35%]">Header Name</th>
                    <th className="px-3 py-2">Value</th>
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
                label: `Tests (${assertionResults.filter((r) => r.passed).length}/${assertionResults.length})`,
                children: (
                  <div className="flex flex-col gap-2 max-h-[340px] overflow-y-auto">
                    {assertionResults.map((res) => (
                      <div key={res.id} className="flex items-center justify-between gap-2 p-2 rounded border border-black/10 dark:border-white/10">
                        <Space size="small">
                          <Tag color={res.passed ? 'success' : 'error'}>{res.passed ? 'PASS' : 'FAIL'}</Tag>
                          <Text strong>{res.label}</Text>
                        </Space>
                        <Text type="secondary" className="text-xs">Actual: {res.actual}</Text>
                      </div>
                    ))}
                  </div>
                ),
              },
            ]
          : []),
      ]}
    />
  )
}
