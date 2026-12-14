import React, { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Card, Col, Row, Segmented, Space, Switch, Typography } from 'antd'
import { SwapOutlined } from '@ant-design/icons'
import { compareJson } from '../utils/jsonDiff'
import { JsonCodeEditor } from './JsonCodeEditor'
import { JsonDiffResultCard, type DiffLayout } from './JsonDiffResultCard'

const { Text } = Typography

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
  const [prevImportSeq, setPrevImportSeq] = useState(importSeq)
  const [prevClearSeq, setPrevClearSeq] = useState(clearSeq)
  const [leftJson, setLeftJson] = useState(importSeq > 0 ? currentInput : DEFAULT_LEFT)
  const [rightJson, setRightJson] = useState(DEFAULT_RIGHT)
  const [ignoreKeyOrder, setIgnoreKeyOrder] = useState(true)
  const [layout, setLayout] = useState<DiffLayout>('inline')

  if (importSeq !== prevImportSeq) {
    setPrevImportSeq(importSeq)
    if (importSeq > 0) setLeftJson(currentInput)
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

      {diffResult.valid && <JsonDiffResultCard diffResult={diffResult} layout={layout} />}
    </Space>
  )
}
