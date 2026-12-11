import React from 'react'
import { Card, Button, Tabs, Space, Typography } from 'antd'
import { InfoCircleOutlined } from '@ant-design/icons'
import type { HttpRequest } from '@/types/http'
import { CorsInfoModal } from '@/components/common/CorsInfoModal'
import { RequestUrlBar } from './components/RequestUrlBar'
import { ParamsTab } from './components/ParamsTab'
import { HeadersTab } from './components/HeadersTab'
import { BodyTab } from './components/BodyTab'
import { AuthTab } from './components/AuthTab'
import { ResponseViewer } from './components/ResponseViewer'
import { useApiClient } from './hooks/useApiClient'

const { Title, Text } = Typography

interface ApiClientToolProps {
  initialRequest?: Partial<HttpRequest>
  onSwitchToExplorer?: () => void
}

export const ApiClientTool: React.FC<ApiClientToolProps> = ({
  initialRequest,
  onSwitchToExplorer,
}) => {
  const client = useApiClient(initialRequest)
  const activeParamsCount = client.params.filter((p) => p.enabled && p.key).length
  const activeHeadersCount = client.headers.filter((h) => h.enabled && h.key).length

  return (
    <div className="tool-container">
      <div className="tool-header">
        <div>
          <Title level={4} style={{ margin: 0 }}>
            REST API Client
          </Title>
          <Text type="secondary">
            Send in-browser HTTP requests (GET, POST, PUT, PATCH, DELETE) with custom headers, query params, and auth.
          </Text>
        </div>
        <Space wrap>
          {onSwitchToExplorer && (
            <Button onClick={onSwitchToExplorer}>Load Predefined API Presets</Button>
          )}
          <Button icon={<InfoCircleOutlined />} onClick={() => client.setCorsModalOpen(true)}>
            CORS & Network Guide
          </Button>
        </Space>
      </div>

      <RequestUrlBar
        method={client.method}
        onMethodChange={client.setMethod}
        url={client.url}
        onUrlChange={client.setUrl}
        loading={client.loading}
        onSend={client.handleSend}
        onCancel={client.handleCancel}
        useProxy={client.useProxy}
        onUseProxyChange={client.setUseProxy}
      />

      <Card style={{ marginBottom: 16 }}>
        <Tabs
          defaultActiveKey="params"
          items={[
            {
              key: 'params',
              label: `Params ${activeParamsCount ? `(${activeParamsCount})` : ''}`,
              children: <ParamsTab params={client.params} onParamsChange={client.setParams} />,
            },
            {
              key: 'headers',
              label: `Headers ${activeHeadersCount ? `(${activeHeadersCount})` : ''}`,
              children: <HeadersTab headers={client.headers} onHeadersChange={client.setHeaders} />,
            },
            {
              key: 'body',
              label: 'Body',
              children: (
                <BodyTab
                  method={client.method}
                  bodyType={client.bodyType}
                  onBodyTypeChange={client.setBodyType}
                  bodyContent={client.bodyContent}
                  onBodyContentChange={client.setBodyContent}
                />
              ),
            },
            {
              key: 'auth',
              label: `Auth ${client.authType !== 'none' ? '(Active)' : ''}`,
              children: (
                <AuthTab
                  authType={client.authType}
                  onAuthTypeChange={client.setAuthType}
                  bearerToken={client.bearerToken}
                  onBearerTokenChange={client.setBearerToken}
                  apiKeyName={client.apiKeyName}
                  onApiKeyNameChange={client.setApiKeyName}
                  apiKeyValue={client.apiKeyValue}
                  onApiKeyValueChange={client.setApiKeyValue}
                  apiKeyLocation={client.apiKeyLocation}
                  onApiKeyLocationChange={client.setApiKeyLocation}
                />
              ),
            },
          ]}
        />
      </Card>

      <ResponseViewer
        loading={client.loading}
        response={client.response}
        errorInfo={client.errorInfo}
        onOpenCorsGuide={() => client.setCorsModalOpen(true)}
        onRetryWithProxy={client.handleRetryWithProxy}
      />

      <CorsInfoModal open={client.corsModalOpen} onClose={() => client.setCorsModalOpen(false)} />
    </div>
  )
}
