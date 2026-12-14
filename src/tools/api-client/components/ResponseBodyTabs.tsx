import React from 'react'
import { Tabs, theme } from 'antd'
import type { HttpResponse } from '@/core/types/http'
import { formatHttpResponseBody } from '@/core/services/http/response-parser'
import { CodeEditor } from '@/core/components/common/CodeEditor'

interface ResponseBodyTabsProps {
  response: HttpResponse
  rawView: boolean
}

export const ResponseBodyTabs: React.FC<ResponseBodyTabsProps> = ({ response, rawView }) => {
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
      ]}
    />
  )
}
