import React, { useMemo, useState } from 'react'
import { Alert, Button, Card, Col, Input, Row, Space, Tag, Typography, theme } from 'antd'
import { SwapOutlined } from '@ant-design/icons'
import { compareJson } from '../utils/jsonDiff'

const { TextArea } = Input
const { Text } = Typography

export interface JsonDiffPanelProps {
  currentInput: string
}

const DEFAULT_LEFT = '{\n  "name": "DevForge",\n  "version": "1.2.0",\n  "features": ["json", "base64"]\n}'
const DEFAULT_RIGHT = '{\n  "name": "DevForge",\n  "version": "1.3.0",\n  "features": ["json", "base64", "diff"],\n  "active": true\n}'

export const JsonDiffPanel: React.FC<JsonDiffPanelProps> = ({ currentInput }) => {
  const { token } = theme.useToken()
  const [leftJson, setLeftJson] = useState(DEFAULT_LEFT)
  const [rightJson, setRightJson] = useState(DEFAULT_RIGHT)

  const diffResult = useMemo(() => compareJson(leftJson, rightJson), [leftJson, rightJson])

  const handleSwap = () => {
    setLeftJson(rightJson)
    setRightJson(leftJson)
  }

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      <Space wrap>
        <Button icon={<SwapOutlined />} onClick={handleSwap}>Swap Sides</Button>
        <Button onClick={() => setLeftJson(currentInput)} disabled={!currentInput.trim()}>
          Load Current Input as Original
        </Button>
      </Space>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title={<Text strong>Original JSON</Text>} className="editor-card">
            <TextArea
              value={leftJson}
              onChange={(e) => setLeftJson(e.target.value)}
              placeholder="Paste original JSON..."
              rows={10}
              className="monospace-editor"
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title={<Text strong>Modified JSON</Text>} className="editor-card">
            <TextArea
              value={rightJson}
              onChange={(e) => setRightJson(e.target.value)}
              placeholder="Paste modified JSON..."
              rows={10}
              className="monospace-editor"
            />
          </Card>
        </Col>
      </Row>

      {!diffResult.valid && diffResult.error && (
        <Alert type="error" showIcon message="Cannot Compare JSON" description={diffResult.error} />
      )}

      {diffResult.valid && (
        <Card
          title={
            <Space wrap>
              <Text strong>Structural Diff</Text>
              <Tag color="success">+{diffResult.stats.addedLines} added</Tag>
              <Tag color="error">-{diffResult.stats.removedLines} removed</Tag>
              {diffResult.stats.addedLines === 0 && diffResult.stats.removedLines === 0 && (
                <Tag color="blue">Identical</Tag>
              )}
            </Space>
          }
          className="editor-card"
        >
          <pre
            style={{
              margin: 0,
              padding: 12,
              maxHeight: 320,
              overflow: 'auto',
              borderRadius: token.borderRadiusSM,
              border: `1px solid ${token.colorBorderSecondary}`,
              backgroundColor: token.colorBgContainer,
              fontFamily: 'monospace',
              fontSize: 13,
              lineHeight: 1.5,
            }}
          >
            {diffResult.changes.map((part, idx) => {
              const prefix = part.added ? '+ ' : part.removed ? '- ' : '  '
              const backgroundColor = part.added
                ? token.colorSuccessBg
                : part.removed
                  ? token.colorErrorBg
                  : 'transparent'
              const color = part.added
                ? token.colorSuccessText
                : part.removed
                  ? token.colorErrorText
                  : token.colorText

              const lines = part.value.replace(/\n$/, '').split('\n')
              return lines.map((line, lineIdx) => (
                <div key={`${idx}-${lineIdx}`} style={{ backgroundColor, color, padding: '0 6px' }}>
                  {prefix}{line}
                </div>
              ))
            })}
          </pre>
        </Card>
      )}
    </Space>
  )
}
