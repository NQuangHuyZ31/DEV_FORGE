import React, { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Card, Col, List, Row, Space, Tag, Typography } from 'antd'
import { validateWithSchema } from '../utils/jsonSchema'
import { JsonCodeEditor } from './JsonCodeEditor'

const { Text } = Typography

export interface JsonSchemaPanelProps {
  currentInput: string
  clearSeq?: number
  onRegisterExport?: (getter: () => { content: string; filename: string }) => void
}

const DEFAULT_SCHEMA = JSON.stringify(
  {
    $schema: 'http://json-schema.org/draft-07/schema#',
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string', minLength: 1 },
    },
  },
  null,
  2,
)

export const JsonSchemaPanel: React.FC<JsonSchemaPanelProps> = ({ currentInput, clearSeq = 0, onRegisterExport }) => {
  const [prevClearSeq, setPrevClearSeq] = useState(clearSeq)
  const [payloadJson, setPayloadJson] = useState<string>(currentInput)
  const [schemaJson, setSchemaJson] = useState<string>(DEFAULT_SCHEMA)

  if (clearSeq !== prevClearSeq) {
    setPrevClearSeq(clearSeq)
    if (clearSeq > 0) setPayloadJson('')
  }

  const result = useMemo(
    () => validateWithSchema(payloadJson, schemaJson),
    [payloadJson, schemaJson],
  )

  useEffect(() => {
    onRegisterExport?.(() => ({
      content: payloadJson,
      filename: 'payload.json',
    }))
  }, [onRegisterExport, payloadJson])

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      <Space wrap>
        <Button onClick={() => setPayloadJson(currentInput)} disabled={!currentInput.trim()}>
          Use Current Input as Payload
        </Button>
        <Button onClick={() => setSchemaJson(DEFAULT_SCHEMA)}>Reset Sample Schema</Button>
      </Space>

      {result.error ? (
        <Alert type="error" showIcon message="Validation Error" description={result.error} />
      ) : result.valid ? (
        <Alert type="success" showIcon message="Schema Validation Passed" description="Payload conforms to the provided JSON Schema." />
      ) : (
        <Alert
          type="error"
          showIcon
          message={`Schema Validation Failed (${result.issues.length} issue${result.issues.length === 1 ? '' : 's'})`}
          description={
            <List
              size="small"
              dataSource={result.issues}
              renderItem={(issue) => (
                <List.Item style={{ padding: '4px 0' }}>
                  <Space wrap>
                    <Tag color="red">{issue.path}</Tag>
                    <Tag>{issue.keyword}</Tag>
                    <Text>{issue.message}</Text>
                  </Space>
                </List.Item>
              )}
            />
          }
        />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title={<Text strong>JSON Payload</Text>} className="editor-card">
            <JsonCodeEditor value={payloadJson} onChange={setPayloadJson} placeholder="Paste JSON payload..." />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title={<Text strong>JSON Schema</Text>} className="editor-card">
            <JsonCodeEditor value={schemaJson} onChange={setSchemaJson} placeholder="Paste JSON Schema..." />
          </Card>
        </Col>
      </Row>
    </Space>
  )
}
