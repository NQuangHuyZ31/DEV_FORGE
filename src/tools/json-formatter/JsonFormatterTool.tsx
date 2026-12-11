import React from 'react'
import { Card, Button, Space, Typography, Alert, Radio, Row, Col, Input } from 'antd'
import { ClearOutlined, CodeOutlined, CheckCircleOutlined, FileTextOutlined } from '@ant-design/icons'
import type { IndentOption } from '@/utils/json'
import { CopyButton } from '@/components/common/CopyButton'
import { useJsonFormatter } from './hooks/useJsonFormatter'

const { TextArea } = Input
const { Text, Title } = Typography

export const JsonFormatterTool: React.FC = () => {
  const jf = useJsonFormatter()

  return (
    <div className="tool-container">
      <div className="tool-header">
        <div>
          <Title level={4} style={{ margin: 0 }}>
            JSON Formatter & Validator
          </Title>
          <Text type="secondary">
            Inspect, validate syntax, beautify or compact JSON with zero server roundtrips.
          </Text>
        </div>
        <Space wrap>
          <Button icon={<FileTextOutlined />} onClick={jf.handleLoadSample}>
            Load Sample
          </Button>
          <Button icon={<ClearOutlined />} onClick={jf.handleClear} danger>
            Clear
          </Button>
        </Space>
      </div>

      <div style={{ margin: '16px 0' }}>
        <Space wrap size="middle">
          <Text strong>Indentation:</Text>
          <Radio.Group
            value={jf.indent}
            onChange={(e) => jf.handleIndentChange(e.target.value as IndentOption)}
          >
            <Radio.Button value={2}>2 Spaces</Radio.Button>
            <Radio.Button value={4}>4 Spaces</Radio.Button>
            <Radio.Button value="minified">Minify / Compact</Radio.Button>
          </Radio.Group>

          <Button type="primary" icon={<CodeOutlined />} onClick={() => jf.handleFormat()}>
            Format JSON
          </Button>
          <Button icon={<CheckCircleOutlined />} onClick={jf.handleValidate}>
            Validate Syntax
          </Button>
        </Space>
      </div>

      {jf.errorInfo && (
        <Alert
          type="error"
          showIcon
          message="JSON Syntax Error"
          description={
            <div>
              <Text>{jf.errorInfo.message}</Text>
              {jf.errorInfo.line && (
                <div style={{ marginTop: 4 }}>
                  <Text type="secondary">
                    Error located near Line {jf.errorInfo.line}, Column {jf.errorInfo.column}
                  </Text>
                </div>
              )}
            </div>
          }
          style={{ marginBottom: 16 }}
        />
      )}

      {jf.isValid === true && !jf.errorInfo && (
        <Alert
          type="success"
          showIcon
          message="Valid JSON"
          description="The JSON syntax is completely valid and follows RFC 8259."
          style={{ marginBottom: 16 }}
        />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <Text strong>Input JSON</Text>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  ({jf.input.length} chars)
                </Text>
              </Space>
            }
            extra={
              <Button size="small" onClick={() => jf.setInput(jf.output)} disabled={!jf.output}>
                Use Formatted as Input
              </Button>
            }
            className="editor-card"
          >
            <TextArea
              value={jf.input}
              onChange={(e) => jf.setInput(e.target.value)}
              placeholder="Paste raw JSON here..."
              rows={16}
              className="monospace-editor"
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <Text strong>Formatted Result</Text>
                {jf.output && (
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    ({jf.output.length} chars)
                  </Text>
                )}
              </Space>
            }
            extra={<CopyButton text={jf.output} size="small" />}
            className="editor-card"
          >
            <TextArea
              value={jf.output}
              readOnly
              placeholder="Formatted output will appear here..."
              rows={16}
              className="monospace-editor"
            />
          </Card>
        </Col>
      </Row>
    </div>
  )
}
