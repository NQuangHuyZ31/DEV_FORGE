import React from 'react'
import { Alert, Space, Typography, Radio, Row, Col, Input } from 'antd'
import { SafetyCertificateOutlined, EyeTwoTone, EyeInvisibleOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { AuthType, ApiKeyLocation } from '@/core/types/http'

const { Text } = Typography

interface AuthTabProps {
  authType: AuthType
  onAuthTypeChange: (type: AuthType) => void
  bearerToken: string
  onBearerTokenChange: (token: string) => void
  apiKeyName: string
  onApiKeyNameChange: (name: string) => void
  apiKeyValue: string
  onApiKeyValueChange: (value: string) => void
  apiKeyLocation: ApiKeyLocation
  onApiKeyLocationChange: (loc: ApiKeyLocation) => void
}

export const AuthTab: React.FC<AuthTabProps> = ({
  authType,
  onAuthTypeChange,
  bearerToken,
  onBearerTokenChange,
  apiKeyName,
  onApiKeyNameChange,
  apiKeyValue,
  onApiKeyValueChange,
  apiKeyLocation,
  onApiKeyLocationChange,
}) => {
  const { t } = useTranslation()
  return (
    <div style={{ maxWidth: 650 }}>
      <Alert
        type="info"
        showIcon
        icon={<SafetyCertificateOutlined />}
        title={t('apiClient.authIsolationTitle')}
        description={t('apiClient.authIsolationDesc')}
        style={{ marginBottom: 16 }}
      />

      <Space orientation="vertical" style={{ width: '100%' }} size="middle">
        <div>
          <Text strong>{t('apiClient.authTypeLabel')}</Text>
          <div style={{ marginTop: 8 }}>
            <Radio.Group
              value={authType}
              onChange={(e) => onAuthTypeChange(e.target.value as AuthType)}
              buttonStyle="solid"
              className="flex flex-wrap gap-y-2"
            >
              <Radio.Button value="none">{t('apiClient.authNone')}</Radio.Button>
              <Radio.Button value="bearer">{t('apiClient.authBearer')}</Radio.Button>
              <Radio.Button value="apikey">{t('apiClient.authApiKey')}</Radio.Button>
            </Radio.Group>
          </div>
        </div>

        {authType === 'bearer' && (
          <div>
            <Text strong>{t('apiClient.bearerTokenLabel')}</Text>
            <Input.Password
              name="api-bearer-token"
              autoComplete="new-password"
              data-lpignore="true"
              data-1p-ignore="true"
              value={bearerToken}
              onChange={(e) => onBearerTokenChange(e.target.value)}
              placeholder={t('apiClient.bearerPlaceholder')}
              iconRender={(visible) => (visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />)}
              style={{ marginTop: 6 }}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>
              {t('apiClient.bearerHintPrefix')} <Text code>Authorization: Bearer &lt;token&gt;</Text>
            </Text>
          </div>
        )}

        {authType === 'apikey' && (
          <Space orientation="vertical" style={{ width: '100%' }} size="small">
            <Row gutter={[12, 12]}>
              <Col xs={24} sm={10}>
                <Text strong>{t('apiClient.apiKeyNameLabel')}</Text>
                <Input
                  value={apiKeyName}
                  onChange={(e) => onApiKeyNameChange(e.target.value)}
                  placeholder={t('apiClient.apiKeyNamePlaceholder')}
                  style={{ marginTop: 4 }}
                />
              </Col>
              <Col xs={24} sm={14}>
                <Text strong>{t('apiClient.apiKeyValueLabel')}</Text>
                <Input.Password
                  name="api-key-secret"
                  autoComplete="new-password"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  value={apiKeyValue}
                  onChange={(e) => onApiKeyValueChange(e.target.value)}
                  placeholder={t('apiClient.apiKeyValuePlaceholder')}
                  iconRender={(visible) => (visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />)}
                  style={{ marginTop: 4 }}
                />
              </Col>
            </Row>

            <div style={{ marginTop: 8 }}>
              <Text strong>{t('apiClient.addToLabel')} </Text>
              <Radio.Group
                value={apiKeyLocation}
                onChange={(e) => onApiKeyLocationChange(e.target.value as ApiKeyLocation)}
              >
                <Radio value="header">{t('apiClient.requestHeaders')}</Radio>
                <Radio value="query">{t('apiClient.queryParams')}</Radio>
              </Radio.Group>
            </div>
          </Space>
        )}
      </Space>
    </div>
  )
}
