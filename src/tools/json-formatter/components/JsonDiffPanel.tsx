import React, { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Card, Col, Row, Segmented, Space, Switch, Tag, Typography, theme } from 'antd'
import { SwapOutlined } from '@ant-design/icons'
import { compareJson } from '../utils/jsonDiff'
import { JsonCodeEditor } from './JsonCodeEditor'

const { Text } = Typography
type DiffLayout = 'inline' | 'side-by-side'

export interface JsonDiffPanelProps {
  currentInput: string
  importSeq?: number
  clearSeq?: number
  onRegisterExport?: (getter: () => { content: string; filename: string }) => void
}

const DEFAULT_LEFT = '{\n  "name": "DevForge",\n  "version": "1.2.0",\n  "features": ["json", "base64"]\n}'
const DEFAULT_RIGHT = '{\n  "version": "1.3.0",\n  "name": "DevForge",\n  "features": ["json", "base64", "diff"],\n  "active": true\n}'

export const JsonDiffPanel: React.FC<JsonDiffPanelProps> = ({
  currentInput,
  importSeq = 0,
  clearSeq = 0,
  onRegisterExport,
}) => {
  const { token } = theme.useToken()
  const [prevImportSeq, setPrevImportSeq] = useState(importSeq)
  const [prevClearSeq, setPrevClearSeq] = useState(clearSeq)
  const [leftJson, setLeftJson] = useState(importSeq > 0 ? currentInput : DEFAULT_LEFT)
  const [rightJson, setRightJson] = useState(DEFAULT_RIGHT)
  const [ignoreKeyOrder, setIgnoreKeyOrder] = useState(true)
  const [layout, setLayout] = useState<DiffLayout>('inline')

  if (importSeq !== prevImportSeq) {
    setPrevImportSeq(importSeq)
    if (importSeq > 0) {
      setLeftJson(currentInput)
    }
  }

  if (clearSeq !== prevClearSeq) {
    setPrevClearSeq(clearSeq)
    if (clearSeq > 0) {
      setLeftJson('')
      setRightJson('')
    }
  }

  const diffResult = useMemo(
    () => compareJson(leftJson, rightJson, { ignoreKeyOrder }),
    [leftJson, rightJson, ignoreKeyOrder],
  )

  useEffect(() => {
    onRegisterExport?.(() => ({
      content: diffResult.rightFormatted || rightJson,
      filename: 'diff-modified.json',
    }))
  }, [diffResult.rightFormatted, onRegisterExport, rightJson])

  const handleSwap = () => {
    setLeftJson(rightJson)
    setRightJson(leftJson)
  }

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      <Space wrap size="middle">
        <Button icon={<SwapOutlined />} onClick={handleSwap}>Swap Sides</Button>
        <Button onClick={() => setLeftJson(currentInput)} disabled={!currentInput.trim()}>
          Load Current Input as Original
        </Button>
        <Space size="small">
          <Switch checked={ignoreKeyOrder} onChange={setIgnoreKeyOrder} aria-label="Ignore Key Order" />
          <Text>Ignore Key Order</Text>
        </Space>
        <Segmented
          value={layout}
          onChange={(v) => setLayout(v as DiffLayout)}
          options={[
            { label: 'Inline Diff', value: 'inline' },
            { label: 'Side-by-Side', value: 'side-by-side' },
          ]}
        />
      </Space>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title={<Text strong>Original JSON</Text>} className="editor-card">
            <JsonCodeEditor value={leftJson} onChange={setLeftJson} height="220px" placeholder="Paste original JSON..." />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title={<Text strong>Modified JSON</Text>} className="editor-card">
            <JsonCodeEditor value={rightJson} onChange={setRightJson} height="220px" placeholder="Paste modified JSON..." />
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
          {layout === 'inline' ? (
            <pre
              style={{
                margin: 0,
                padding: 12,
                maxHeight: 320,
                overflow: 'auto',
                borderRadius: token.borderRadiusSM,
                border: `1px solid ${token.colorBorderSecondary}`,
                backgroundColor: token.colorBgContainer,
                fontFamily: token.fontFamilyCode,
                fontSize: 13,
                lineHeight: 1.5,
              }}
            >
              {diffResult.changes.map((part, idx) => {
                const prefix = part.added ? '+ ' : part.removed ? '- ' : '  '
                const backgroundColor = part.added ? token.colorSuccessBg : part.removed ? token.colorErrorBg : 'transparent'
                const color = part.added ? token.colorSuccessText : part.removed ? token.colorErrorText : token.colorText
                return part.value.replace(/\n$/, '').split('\n').map((line, lineIdx) => (
                  <div key={`${idx}-${lineIdx}`} style={{ backgroundColor, color, padding: '0 6px' }}>
                    {prefix}{line}
                  </div>
                ))
              })}
            </pre>
          ) : (
            <Row gutter={[12, 12]}>
              <Col xs={24} lg={12}>
                <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>Original (Normalized)</Text>
                <JsonCodeEditor value={diffResult.leftFormatted} readOnly enableJsonLint={false} height="280px" />
              </Col>
              <Col xs={24} lg={12}>
                <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>Modified (Normalized)</Text>
                <JsonCodeEditor value={diffResult.rightFormatted} readOnly enableJsonLint={false} height="280px" />
              </Col>
            </Row>
          )}
        </Card>
      )}
    </Space>
  )
}
