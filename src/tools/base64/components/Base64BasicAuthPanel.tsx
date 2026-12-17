import React from 'react'
import { Alert, Card, Col, Descriptions, Input, Row, Space, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import type { BasicAuthInspectResult, encodeBasicAuth } from '../utils/tokenInspector'

const { TextArea } = Input
const { Text } = Typography

export interface Base64BasicAuthPanelProps {
  basicInput: string
  onBasicInputChange: (value: string) => void
  basicDecodeResult: BasicAuthInspectResult
  username: string
  onUsernameChange: (value: string) => void
  password: string
  onPasswordChange: (value: string) => void
  basicEncodeResult: ReturnType<typeof encodeBasicAuth>
}

export const Base64BasicAuthPanel: React.FC<Base64BasicAuthPanelProps> = ({
  basicInput,
  onBasicInputChange,
  basicDecodeResult,
  username,
  onUsernameChange,
  password,
  onPasswordChange,
  basicEncodeResult,
}) => {
  const { t } = useTranslation()
  return (
  <Row gutter={[16, 16]}>
    <Col xs={24} lg={12}>
      <Card title={<Text strong>{t('base64.decodeBasicTitle')}</Text>} className="editor-card">
        <TextArea
          value={basicInput}
          onChange={(e) => onBasicInputChange(e.target.value)}
          placeholder={t('base64.basicPlaceholder')}
          rows={3}
          className="monospace-editor"
        />
        {basicDecodeResult.error && (
          <Alert type="error" showIcon message={basicDecodeResult.error} style={{ marginTop: 12 }} />
        )}
        {basicDecodeResult.success && (
          <Descriptions size="small" bordered column={1} style={{ marginTop: 12 }}>
            <Descriptions.Item label={t('base64.usernameLabel')}>
              <Space>
                <Text code>{basicDecodeResult.username}</Text>
                <CopyButton text={basicDecodeResult.username ?? ''} size="small" />
              </Space>
            </Descriptions.Item>
            <Descriptions.Item label={t('base64.passwordLabel')}>
              <Space>
                <Text code>{basicDecodeResult.password}</Text>
                <CopyButton text={basicDecodeResult.password ?? ''} size="small" />
              </Space>
            </Descriptions.Item>
          </Descriptions>
        )}
      </Card>
    </Col>
    <Col xs={24} lg={12}>
      <Card
        title={<Text strong>{t('base64.encodeBasicTitle')}</Text>}
        extra={<CopyButton text={basicEncodeResult.header} size="small" />}
        className="editor-card"
      >
        <Space direction="vertical" style={{ width: '100%' }} size="small">
          <Input addonBefore={t('base64.usernameLabel')} value={username} onChange={(e) => onUsernameChange(e.target.value)} />
          <Input addonBefore={t('base64.passwordLabel')} value={password} onChange={(e) => onPasswordChange(e.target.value)} />
          <TextArea value={basicEncodeResult.header} readOnly rows={3} className="monospace-editor" />
        </Space>
      </Card>
    </Col>
  </Row>
  )
}
