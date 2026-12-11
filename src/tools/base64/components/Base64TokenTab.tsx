import React, { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Card, Col, Descriptions, Input, Row, Segmented, Space, Tag, Typography } from 'antd'
import { CopyButton } from '@/core/components/common/CopyButton'
import { encodeBasicAuth, inspectBasicAuth, inspectJwt } from '../utils/tokenInspector'

const { TextArea } = Input
const { Text } = Typography

type TokenMode = 'jwt' | 'basic'
const SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkRldkZvcmdlIFVzZXIiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3MDAwMDAwMDAsImV4cCI6MTk5OTk5OTk5OX0.signature'
const SAMPLE_BASIC = 'Authorization: Basic ZGV2Zm9yZ2U6c3VwZXItc2VjcmV0'

export interface Base64TokenTabProps {
  defaultToken?: string
  onRegisterExport?: (getter: () => { content: string; filename: string }) => void
}

export const Base64TokenTab: React.FC<Base64TokenTabProps> = ({ defaultToken, onRegisterExport }) => {
  const [mode, setMode] = useState<TokenMode>(() =>
    defaultToken?.trim().toLowerCase().includes('basic ') ? 'basic' : 'jwt',
  )
  const [jwtInput, setJwtInput] = useState<string>(defaultToken ?? SAMPLE_JWT)
  const [basicInput, setBasicInput] = useState<string>(defaultToken ?? SAMPLE_BASIC)
  const [username, setUsername] = useState<string>('devforge')
  const [password, setPassword] = useState<string>('super-secret')

  const jwtResult = useMemo(() => inspectJwt(jwtInput), [jwtInput])
  const basicDecodeResult = useMemo(() => inspectBasicAuth(basicInput), [basicInput])
  const basicEncodeResult = useMemo(() => encodeBasicAuth(username, password), [username, password])

  const headerJson = jwtResult.header ? JSON.stringify(jwtResult.header, null, 2) : ''
  const payloadJson = jwtResult.payload ? JSON.stringify(jwtResult.payload, null, 2) : ''

  useEffect(() => {
    onRegisterExport?.(() =>
      mode === 'jwt'
        ? {
            content: jwtResult.success
              ? JSON.stringify({ header: jwtResult.header, payload: jwtResult.payload }, null, 2)
              : jwtInput,
            filename: 'jwt-decoded.json',
          }
        : {
            content: basicDecodeResult.success
              ? JSON.stringify({ username: basicDecodeResult.username, password: basicDecodeResult.password }, null, 2)
              : basicInput,
            filename: 'basic-auth.json',
          },
    )
  }, [basicDecodeResult, basicInput, jwtInput, jwtResult, mode, onRegisterExport])

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      <Space wrap>
        <Segmented
          value={mode}
          onChange={(v) => setMode(v as TokenMode)}
          options={[
            { label: 'JWT Inspector', value: 'jwt' },
            { label: 'Basic Auth (user:pass)', value: 'basic' },
          ]}
        />
        {mode === 'jwt' ? (
          <Button size="small" onClick={() => setJwtInput(SAMPLE_JWT)}>Load Sample JWT</Button>
        ) : (
          <Button size="small" onClick={() => setBasicInput(SAMPLE_BASIC)}>Load Sample Basic Auth</Button>
        )}
      </Space>

      {mode === 'jwt' ? (
        <>
          <Alert
            type="warning"
            showIcon
            message="Client-side decode only — JWT signature is not verified."
          />
          <Card title={<Text strong>JWT Token</Text>} className="editor-card">
            <TextArea
              value={jwtInput}
              onChange={(e) => setJwtInput(e.target.value)}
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
                <Card title={<Text strong>Header</Text>} extra={<CopyButton text={headerJson} size="small" />} className="editor-card">
                  <TextArea value={headerJson} readOnly rows={8} className="monospace-editor" />
                </Card>
              </Col>
              <Col xs={24} lg={12}>
                <Card title={<Text strong>Payload</Text>} extra={<CopyButton text={payloadJson} size="small" />} className="editor-card">
                  <TextArea value={payloadJson} readOnly rows={8} className="monospace-editor" />
                </Card>
              </Col>
            </Row>
          )}
        </>
      ) : (
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={12}>
            <Card title={<Text strong>Decode Basic Auth</Text>} className="editor-card">
              <TextArea
                value={basicInput}
                onChange={(e) => setBasicInput(e.target.value)}
                placeholder="Paste Authorization: Basic <base64> or raw Base64..."
                rows={3}
                className="monospace-editor"
              />
              {basicDecodeResult.error && (
                <Alert type="error" showIcon message={basicDecodeResult.error} style={{ marginTop: 12 }} />
              )}
              {basicDecodeResult.success && (
                <Descriptions size="small" bordered column={1} style={{ marginTop: 12 }}>
                  <Descriptions.Item label="Username">
                    <Space><Text code>{basicDecodeResult.username}</Text><CopyButton text={basicDecodeResult.username ?? ''} size="small" /></Space>
                  </Descriptions.Item>
                  <Descriptions.Item label="Password">
                    <Space><Text code>{basicDecodeResult.password}</Text><CopyButton text={basicDecodeResult.password ?? ''} size="small" /></Space>
                  </Descriptions.Item>
                </Descriptions>
              )}
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card
              title={<Text strong>Encode Basic Auth</Text>}
              extra={<CopyButton text={basicEncodeResult.header} size="small" />}
              className="editor-card"
            >
              <Space direction="vertical" style={{ width: '100%' }} size="small">
                <Input addonBefore="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
                <Input addonBefore="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
                <TextArea value={basicEncodeResult.header} readOnly rows={3} className="monospace-editor" />
              </Space>
            </Card>
          </Col>
        </Row>
      )}
    </Space>
  )
}
