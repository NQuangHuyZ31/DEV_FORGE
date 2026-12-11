import React from 'react'
import { Card, Button, Space, Typography, Alert, Radio, Row, Col, Input } from 'antd'
import { ClearOutlined, LinkOutlined } from '@ant-design/icons'
import type { UrlEncodeMode } from '@/utils/url'
import { CopyButton } from '@/components/common/CopyButton'
import { useUrlEncoder, type UrlActionType } from './hooks/useUrlEncoder'

const { TextArea } = Input
const { Text, Title } = Typography

export const UrlEncoderTool: React.FC = () => {
  const ue = useUrlEncoder()

  return (
    <div className="tool-container">
      <div className="tool-header">
        <div>
          <Title level={4} style={{ margin: 0 }}>
            URL Encoder & Decoder
          </Title>
          <Text type="secondary">
            Safely percent-encode and decode URL components and complete URLs with full Unicode support.
          </Text>
        </div>
        <Space wrap>
          <Button icon={<ClearOutlined />} onClick={ue.handleClear} danger>
            Clear
          </Button>
        </Space>
      </div>

      <div style={{ margin: '16px 0' }}>
        <Space size="middle" wrap>
          <Text strong>Operation:</Text>
          <Radio.Group
            value={ue.action}
            onChange={(e) => ue.handleActionChange(e.target.value as UrlActionType)}
            buttonStyle="solid"
          >
            <Radio.Button value="encode">Encode URL</Radio.Button>
            <Radio.Button value="decode">Decode URL</Radio.Button>
          </Radio.Group>

          <Text strong style={{ marginLeft: 8 }}>
            Encoding Scope:
          </Text>
          <Radio.Group
            value={ue.mode}
            onChange={(e) => ue.handleModeChange(e.target.value as UrlEncodeMode)}
          >
            <Radio.Button value="component">Component (encodeURIComponent)</Radio.Button>
            <Radio.Button value="full">Full URL (encodeURI)</Radio.Button>
          </Radio.Group>
        </Space>
      </div>

      {ue.error && (
        <Alert
          type="error"
          showIcon
          message="URL Processing Error"
          description={ue.error}
          style={{ marginBottom: 16 }}
        />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <LinkOutlined />
                <Text strong>{ue.action === 'encode' ? 'Raw URL / Text' : 'Encoded String'}</Text>
              </Space>
            }
            className="editor-card"
          >
            <TextArea
              value={ue.input}
              onChange={(e) => ue.handleInputChange(e.target.value)}
              placeholder={
                ue.action === 'encode'
                  ? 'Paste raw URL or query text...'
                  : 'Paste percent-encoded URL (e.g. %20, %E1%BA%A1)...'
              }
              rows={12}
              className="monospace-editor"
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <Text strong>{ue.action === 'encode' ? 'Encoded Output' : 'Decoded Output'}</Text>
                {ue.output && (
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    ({ue.output.length} characters)
                  </Text>
                )}
              </Space>
            }
            extra={<CopyButton text={ue.output} size="small" />}
            className="editor-card"
          >
            <TextArea
              value={ue.output}
              readOnly
              placeholder="Result will appear automatically here..."
              rows={12}
              className="monospace-editor"
            />
          </Card>
        </Col>
      </Row>
    </div>
  )
}
