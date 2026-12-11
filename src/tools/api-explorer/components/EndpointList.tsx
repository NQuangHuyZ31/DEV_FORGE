import React from 'react'
import { Card, List, Space, Tag, Typography } from 'antd'
import type { ApiEndpoint } from '@/core/types/integration'
import { METHOD_COLORS } from '../configs/methodColors'

const { Text } = Typography

interface EndpointListProps {
  endpoints: ApiEndpoint[]
  selectedEndpointId: string
  onSelectEndpoint: (endpoint: ApiEndpoint) => void
}

export const EndpointList: React.FC<EndpointListProps> = ({
  endpoints,
  selectedEndpointId,
  onSelectEndpoint,
}) => (
  <Card title="Available Endpoints" className="editor-card" styles={{ body: { padding: 0 } }}>
    <List
      dataSource={endpoints}
      renderItem={(endpoint) => {
        const isSelected = endpoint.id === selectedEndpointId
        return (
          <List.Item
            onClick={() => onSelectEndpoint(endpoint)}
            style={{
              cursor: 'pointer',
              padding: '12px 16px',
              background: isSelected
                ? 'var(--selected-item-bg, rgba(22, 119, 255, 0.08))'
                : 'transparent',
              borderLeft: isSelected ? '3px solid #1677ff' : '3px solid transparent',
              transition: 'all 0.2s',
            }}
          >
            <div style={{ width: '100%' }}>
              <Space style={{ marginBottom: 4 }}>
                <Tag
                  color={METHOD_COLORS[endpoint.method]}
                  style={{ fontWeight: 700, minWidth: 50, textAlign: 'center' }}
                >
                  {endpoint.method}
                </Tag>
                <Text strong>{endpoint.name}</Text>
              </Space>
              <div>
                <Text code style={{ fontSize: 12 }}>
                  {endpoint.path}
                </Text>
              </div>
            </div>
          </List.Item>
        )
      }}
    />
  </Card>
)
