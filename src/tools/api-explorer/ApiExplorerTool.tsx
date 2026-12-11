import React from 'react'
import { Card, Row, Col, Typography, Space, Tag, Button, Tabs } from 'antd'
import { LinkOutlined, CheckCircleOutlined, ApartmentOutlined } from '@ant-design/icons'
import { availableIntegrations } from '@/integrations/registry'
import type { HttpRequest } from '@/types/http'
import { useApiExplorer } from './hooks/useApiExplorer'
import { EndpointList } from './components/EndpointList'
import { EndpointInspector } from './components/EndpointInspector'

const { Title, Text } = Typography

interface ApiExplorerToolProps {
  onLoadIntoClient: (req: HttpRequest) => void
}

export const ApiExplorerTool: React.FC<ApiExplorerToolProps> = ({ onLoadIntoClient }) => {
  const explorer = useApiExplorer(onLoadIntoClient)

  return (
    <div className="tool-container">
      <div className="tool-header">
        <div>
          <Title level={4} style={{ margin: 0 }}>
            Predefined APIs Explorer
          </Title>
          <Text type="secondary">
            Verified, CORS-enabled public API integrations ready to test, simulate, or import into the API Client.
          </Text>
        </div>
        <Space wrap>
          <Tag color="green" icon={<CheckCircleOutlined />}>
            CORS Guaranteed
          </Tag>
        </Space>
      </div>

      <Tabs
        activeKey={explorer.activeIntegrationId}
        onChange={explorer.handleSelectIntegration}
        items={availableIntegrations.map((integration) => ({
          key: integration.id,
          label: (
            <Space>
              <ApartmentOutlined />
              <span>{integration.name}</span>
            </Space>
          ),
        }))}
        style={{ marginTop: 12 }}
      />

      <Card size="small" style={{ marginBottom: 16 }}>
        <Row justify="space-between" align="middle">
          <Col>
            <Space direction="vertical" size={2}>
              <Text strong>{explorer.currentIntegration.name}</Text>
              <Text type="secondary">{explorer.currentIntegration.description}</Text>
              <Text code style={{ fontSize: 13 }}>
                Base URL: {explorer.currentIntegration.baseUrl}
              </Text>
            </Space>
          </Col>
          <Col>
            {explorer.currentIntegration.docUrl && (
              <Button
                type="link"
                href={explorer.currentIntegration.docUrl}
                target="_blank"
                icon={<LinkOutlined />}
              >
                Official Docs
              </Button>
            )}
          </Col>
        </Row>
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={10} lg={8}>
          <EndpointList
            endpoints={explorer.currentIntegration.endpoints}
            selectedEndpointId={explorer.selectedEndpoint.id}
            onSelectEndpoint={explorer.handleSelectEndpoint}
          />
        </Col>
        <Col xs={24} md={14} lg={16}>
          <EndpointInspector
            integration={explorer.currentIntegration}
            endpoint={explorer.selectedEndpoint}
            executing={explorer.executing}
            quickResponse={explorer.quickResponse}
            quickError={explorer.quickError}
            onQuickRun={explorer.handleQuickRun}
            onOpenInClient={explorer.handleOpenInClient}
          />
        </Col>
      </Row>
    </div>
  )
}
