import React from 'react'
import { Tabs, Input } from 'antd'
import type { HttpResponse } from '@/types/http'

const { TextArea } = Input

interface ResponseBodyTabsProps {
  response: HttpResponse
  rawView: boolean
}

export const ResponseBodyTabs: React.FC<ResponseBodyTabsProps> = ({ response, rawView }) => {
  const formattedBody =
    !rawView && response.isJson && response.parsedJson
      ? JSON.stringify(response.parsedJson, null, 2)
      : response.body

  return (
    <Tabs
      defaultActiveKey="body"
      items={[
        {
          key: 'body',
          label: 'Response Body',
          children: (
            <TextArea
              value={formattedBody}
              readOnly
              rows={16}
              className="monospace-editor"
            />
          ),
        },
        {
          key: 'headers',
          label: `Headers (${Object.keys(response.headers).length})`,
          children: (
            <div style={{ maxHeight: 350, overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, fontFamily: 'monospace' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                    <th style={{ padding: '8px 12px', width: '35%' }}>Header Name</th>
                    <th style={{ padding: '8px 12px' }}>Value</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(response.headers).map(([k, v]) => (
                    <tr key={k} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '6px 12px', color: '#1677ff', fontWeight: 600 }}>{k}</td>
                      <td style={{ padding: '6px 12px', wordBreak: 'break-all' }}>{v}</td>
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
