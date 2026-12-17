import React from 'react'
import { Alert, Card, Col, Input, Row, Space, Tag, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import type { JwtInspectResult } from '../utils/tokenInspector'

const { TextArea } = Input
const { Text } = Typography

export interface Base64JwtPanelProps {
  jwtInput: string
  onJwtInputChange: (value: string) => void
  jwtResult: JwtInspectResult
}

export const Base64JwtPanel: React.FC<Base64JwtPanelProps> = ({
  jwtInput,
  onJwtInputChange,
  jwtResult,
}) => {
  const { t } = useTranslation()
  const headerJson = jwtResult.header ? JSON.stringify(jwtResult.header, null, 2) : ''
  const payloadJson = jwtResult.payload ? JSON.stringify(jwtResult.payload, null, 2) : ''

  return (
    <>
      <Alert
        type="warning"
        showIcon
        message={t('base64.jwtWarning')}
      />
      <Card title={<Text strong>{t('base64.jwtTokenTitle')}</Text>} className="editor-card">
        <TextArea
          value={jwtInput}
          onChange={(e) => onJwtInputChange(e.target.value)}
          placeholder={t('base64.jwtPlaceholder')}
          rows={3}
          className="monospace-editor"
        />
        {jwtResult.success && (
          <Space wrap style={{ marginTop: 10 }}>
            {jwtResult.isExpired === true && <Tag color="error">{t('base64.expired')}</Tag>}
            {jwtResult.isExpired === false && <Tag color="success">{t('base64.notExpired')}</Tag>}
            {jwtResult.isExpired === undefined && <Tag>{t('base64.noExpClaim')}</Tag>}
            {jwtResult.issuedAt && <Text type="secondary">iat: {jwtResult.issuedAt}</Text>}
            {jwtResult.expiresAt && <Text type="secondary">exp: {jwtResult.expiresAt}</Text>}
          </Space>
        )}
      </Card>

      {!jwtResult.success && jwtResult.error && (
        <Alert type="error" showIcon message={t('base64.invalidJwt')} description={jwtResult.error} />
      )}

      {jwtResult.success && (
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={12}>
            <Card
              title={<Text strong>{t('base64.headerTitle')}</Text>}
              extra={<CopyButton text={headerJson} size="small" />}
              className="editor-card"
            >
              <TextArea value={headerJson} readOnly rows={8} className="monospace-editor" />
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card
              title={<Text strong>{t('base64.payloadTitle')}</Text>}
              extra={<CopyButton text={payloadJson} size="small" />}
              className="editor-card"
            >
              <TextArea value={payloadJson} readOnly rows={8} className="monospace-editor" />
            </Card>
          </Col>
        </Row>
      )}
    </>
  )
}
