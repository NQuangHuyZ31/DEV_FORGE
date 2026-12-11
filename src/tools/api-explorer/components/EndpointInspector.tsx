import React from 'react'
import { Card, Space, Tag, Button, Descriptions, Divider, Alert, Spin, Typography } from 'antd'
import { SendOutlined, PlayCircleOutlined } from '@ant-design/icons'
import type { ApiEndpoint, ApiIntegration } from '@/types/integration'
import type { HttpResponse, HttpErrorInfo } from '@/types/http'
import { StatusBadge } from '@/components/common/StatusBadge'
import { CopyButton } from '@/components/common/CopyButton'
import { METHOD_COLORS } from '../configs/methodColors'

const { Text } = Typography

interface EndpointInspectorProps {
  integration: ApiIntegration
  endpoint: ApiEndpoint
  executing: boolean
  quickResponse: HttpResponse | null
  quickError: HttpErrorInfo | null
  onQuickRun: () => void
  onOpenInClient: () => void
}

export const EndpointInspector: React.FC<EndpointInspectorProps> = ({
  integration,
  endpoint,
  executing,
  quickResponse,
  quickError,
  onQuickRun,
  onOpenInClient,
}) => (
  <Card
    title={
      <Space>
        <Tag color={METHOD_COLORS[endpoint.method]} style={{ fontWeight: 700 }}>
          {endpoint.method}
        </Tag>
        <span>{endpoint.name}</span>
      </Space>
    }
    extra={
      <Space wrap>
        <Button type="primary" icon={<PlayCircleOutlined />} onClick={onQuickRun} loading={executing}>
          Quick Run
        </Button>
        <Button icon={<SendOutlined />} onClick={onOpenInClient}>
          Open in API Client
        </Button>
      </Space>
    }
  >
    <Descriptions bordered size="small" column={1}>
      <Descriptions.Item label="Target URL">
        <Text code>
          {integration.baseUrl}
          {endpoint.path}
        </Text>
      </Descriptions.Item>
      <Descriptions.Item label="Description">{endpoint.description}</Descriptions.Item>
      {endpoint.queryParams && endpoint.queryParams.length > 0 && (
        <Descriptions.Item label="Default Parameters">
          {endpoint.queryParams.map((p) => (
            <div key={p.key}>
              <Text code>{p.key}</Text> = <Text>{p.value}</Text>{' '}
              {p.description && <Text type="secondary">({p.description})</Text>}
            </div>
          ))}
        </Descriptions.Item>
      )}
      {endpoint.bodyTemplate && (
        <Descriptions.Item label="Body Template">
          <pre
            style={{
              maxHeight: 120,
              overflow: 'auto',
              background: 'var(--code-bg, rgba(0, 0, 0, 0.03))',
              padding: 8,
              borderRadius: 4,
              fontSize: 12,
              margin: 0,
            }}
          >
            {endpoint.bodyTemplate}
          </pre>
        </Descriptions.Item>
      )}
    </Descriptions>

    <Divider style={{ margin: '16px 0' }} />
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
      <Text strong>Quick Run Result</Text>
      {quickResponse && (
        <Space>
          <StatusBadge status={quickResponse.status} statusText={quickResponse.statusText} />
          <Tag color="blue">{quickResponse.durationMs} ms</Tag>
          <CopyButton text={quickResponse.body} size="small" />
        </Space>
      )}
    </div>

    {executing && (
      <div style={{ padding: '24px 0', textAlign: 'center' }}>
        <Spin />
        <div style={{ marginTop: 8 }}>
          <Text type="secondary">Calling endpoint...</Text>
        </div>
      </div>
    )}

    {quickError && !executing && (
      <Alert type="error" showIcon message={quickError.title} description={quickError.message} style={{ marginBottom: 12 }} />
    )}

    {quickResponse && !executing && (
      <pre
        style={{
          maxHeight: 280,
          overflow: 'auto',
          background: 'var(--code-bg, rgba(0, 0, 0, 0.03))',
          padding: 12,
          borderRadius: 6,
          fontSize: 13,
          fontFamily: 'monospace',
          margin: 0,
        }}
      >
        {quickResponse.isJson && quickResponse.parsedJson
          ? JSON.stringify(quickResponse.parsedJson, null, 2)
          : quickResponse.body}
      </pre>
    )}

    {!quickResponse && !quickError && !executing && (
      <div style={{ padding: '20px 0', textAlign: 'center' }}>
        <Text type="secondary">
          Click "Quick Run" to test this endpoint instantly, or "Open in API Client" to inspect headers and parameters.
        </Text>
      </div>
    )}
  </Card>
)
