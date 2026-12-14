import React from 'react'
import { Button, Card, Input, Select, Space, Tag, Tooltip, Typography } from 'antd'
import { CodeOutlined, SaveOutlined, SendOutlined, StopOutlined, ThunderboltOutlined } from '@ant-design/icons'
import type { HttpMethod } from '@/core/types/http'
import { HTTP_METHOD_COLORS } from '../configs/httpMethods'

const { Text } = Typography

interface RequestUrlBarProps {
  method: HttpMethod
  onMethodChange: (m: HttpMethod) => void
  url: string
  onUrlChange: (url: string) => void
  loading: boolean
  onSend: () => void
  onCancel: () => void
  useProxy: boolean
  onUseProxyChange: (useProxy: boolean) => void
  onOpenImportCurl: () => void
  onOpenSaveModal: () => void
}

export const RequestUrlBar: React.FC<RequestUrlBarProps> = ({
  method,
  onMethodChange,
  url,
  onUrlChange,
  loading,
  onSend,
  onCancel,
  useProxy,
  onUseProxyChange,
  onOpenImportCurl,
  onOpenSaveModal,
}) => {
  return (
    <Card style={{ margin: '16px 0' }} className="url-bar-card">
      <Space.Compact style={{ width: '100%' }}>
        <Select
          value={method}
          onChange={(val) => onMethodChange(val as HttpMethod)}
          style={{ width: 120, fontWeight: 700 }}
          options={(Object.keys(HTTP_METHOD_COLORS) as HttpMethod[]).map((m) => ({
            value: m,
            label: <span style={{ color: HTTP_METHOD_COLORS[m] }}>{m}</span>,
          }))}
        />
        <Input
          value={url}
          onChange={(e) => onUrlChange(e.target.value)}
          placeholder="Enter request URL (e.g. {{baseUrl}}/posts/1)"
          onPressEnter={onSend}
          className="monospace-editor"
        />
        {loading ? (
          <Button type="primary" danger icon={<StopOutlined />} onClick={onCancel}>
            Cancel
          </Button>
        ) : (
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={onSend}
            style={{ background: HTTP_METHOD_COLORS[method], borderColor: HTTP_METHOD_COLORS[method] }}
          >
            Send
          </Button>
        )}
      </Space.Compact>

      <div className="flex justify-between items-center mt-2.5 flex-wrap gap-2">
        <Space size="small" wrap>
          <Tooltip title="Enable CORS Proxy to bypass browser CORS restrictions for public or local APIs.">
            <Tag.CheckableTag
              checked={useProxy}
              onChange={onUseProxyChange}
              style={{
                borderRadius: 4,
                padding: '2px 10px',
                border: useProxy ? '1px solid #722ed1' : '1px solid rgba(140, 140, 140, 0.35)',
                background: useProxy ? 'rgba(114, 46, 209, 0.2)' : 'transparent',
                cursor: 'pointer',
                fontWeight: 500,
              }}
            >
              <ThunderboltOutlined style={{ color: useProxy ? '#722ed1' : '#8c8c8c', marginRight: 5 }} />
              {useProxy ? 'CORS Proxy: ON (Bypass CORS)' : 'CORS Proxy: OFF (Direct Browser)'}
            </Tag.CheckableTag>
          </Tooltip>
          {useProxy && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              Requests are routed through the proxy to bypass browser Same-Origin checks.
            </Text>
          )}
        </Space>
        <Space size="small">
          <Button size="small" icon={<CodeOutlined />} onClick={onOpenImportCurl}>
            Import cURL
          </Button>
          <Button size="small" icon={<SaveOutlined />} onClick={onOpenSaveModal}>
            Save
          </Button>
        </Space>
      </div>
    </Card>
  )
}
