import React, { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Card, Col, Input, Row, Space, Tag, Typography } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { CopyButton } from '@/core/components/common/CopyButton'
import { runJsonPathQuery } from '../utils/jsonQuery'
import { JsonCodeEditor } from './JsonCodeEditor'

const { Text } = Typography

export interface JsonQueryPanelProps {
  currentInput: string
  clearSeq?: number
  onRegisterExport?: (getter: () => { content: string; filename: string }) => void
}

const PRESET_QUERIES = ['$.*', '$..*', '$[0]', '$.items[*]', '$.users[*].email']

export const JsonQueryPanel: React.FC<JsonQueryPanelProps> = ({ currentInput, clearSeq = 0, onRegisterExport }) => {
  const [prevClearSeq, setPrevClearSeq] = useState(clearSeq)
  const [sourceJson, setSourceJson] = useState<string>(currentInput)
  const [expression, setExpression] = useState<string>('$.*')

  if (clearSeq !== prevClearSeq) {
    setPrevClearSeq(clearSeq)
    if (clearSeq > 0) setSourceJson('')
  }

  const result = useMemo(
    () => runJsonPathQuery(sourceJson, expression),
    [sourceJson, expression],
  )

  useEffect(() => {
    onRegisterExport?.(() => ({
      content: result.formatted || sourceJson,
      filename: 'query-result.json',
    }))
  }, [onRegisterExport, result.formatted, sourceJson])

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      <Space.Compact style={{ width: '100%' }}>
        <Input
          prefix={<SearchOutlined />}
          value={expression}
          onChange={(e) => setExpression(e.target.value)}
          placeholder="Enter JSONPath expression (e.g. $.users[*].email)..."
          allowClear
        />
        <Button onClick={() => setSourceJson(currentInput)} disabled={!currentInput.trim()}>
          Use Current Input
        </Button>
      </Space.Compact>

      <Space wrap size="small">
        <Text type="secondary">Presets:</Text>
        {PRESET_QUERIES.map((preset) => (
          <Tag
            key={preset}
            color={expression === preset ? 'blue' : 'default'}
            style={{ cursor: 'pointer' }}
            onClick={() => setExpression(preset)}
          >
            {preset}
          </Tag>
        ))}
      </Space>

      {!result.success && result.error && (
        <Alert type="error" showIcon message="JSONPath Query Error" description={result.error} />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title={<Text strong>Source JSON</Text>} className="editor-card">
            <JsonCodeEditor value={sourceJson} onChange={setSourceJson} placeholder="Paste JSON to query..." />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <Text strong>Query Matches</Text>
                {result.success && <Tag color="blue">{result.count} matched</Tag>}
              </Space>
            }
            extra={<CopyButton text={result.formatted} size="small" />}
            className="editor-card"
          >
            <JsonCodeEditor
              value={result.formatted}
              readOnly
              enableJsonLint={false}
              placeholder="Query results will appear here..."
            />
          </Card>
        </Col>
      </Row>
    </Space>
  )
}
