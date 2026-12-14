import React from 'react'
import { Alert, Card, Col, Input, Row, Space, Tag, Typography } from 'antd'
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
  const headerJson = jwtResult.header ? JSON.stringify(jwtResult.header, null, 2) : ''
  const payloadJson = jwtResult.payload ? JSON.stringify(jwtResult.payload, null, 2) : ''

  return (
    <>
      <Alert
        type="warning"
        showIcon
        message="Client-side decode only — JWT signature is not verified."
      />
      <Card title={<Text strong>JWT Token</Text>} className="editor-card">
        <TextArea
          value={jwtInput}
          onChange={(e) => onJwtInputChange(e.target.value)}
          placeholder="Paste JWT token (Bearer prefix optional)..."
          rows={3}
          className="monospace-editor"
        />
        {jwtResult.success && (
          <Space wrap style={{ marginTop: 10 }}>
            {jwtResult.isExpired === true && <Tag color="error">Expired</Tag>}
            {jwtResult.isExpired === false && <Tag color="success">Not Expired</Tag>}
            {jwtResult.isExpired === undefined && <Tag>No exp claim</Tag>}
            {jwtResult.issuedAt && <Text type="secondary">iat: {jwtResult.issuedAt}</Text>}
            {jwtResult.expiresAt && <Text type="secondary">exp: {jwtResult.expiresAt}</Text>}
          </Space>
        )}
      </Card>

      {!jwtResult.success && jwtResult.error && (
        <Alert type="error" showIcon message="Invalid JWT" description={jwtResult.error} />
      )}

      {jwtResult.success && (
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={12}>
            <Card
              title={<Text strong>Header</Text>}
              extra={<CopyButton text={headerJson} size="small" />}
              className="editor-card"
            >
              <TextArea value={headerJson} readOnly rows={8} className="monospace-editor" />
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card
              title={<Text strong>Payload</Text>}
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
