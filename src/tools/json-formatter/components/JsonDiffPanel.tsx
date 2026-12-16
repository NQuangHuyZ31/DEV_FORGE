import React, { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Card, Col, Row, Segmented, Space, Switch, Typography } from 'antd'
import { SwapOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { compareJson } from '../utils/jsonDiff'
import { JsonCodeEditor } from './JsonCodeEditor'
import { JsonDiffResultCard, type DiffLayout } from './JsonDiffResultCard'
import { DEFAULT_DIFF_LEFT, DEFAULT_DIFF_RIGHT } from '../configs/diffDefaults'

const { Text } = Typography

export interface JsonDiffPanelProps {
  currentInput: string
  importSeq?: number
  clearSeq?: number
  onRegisterExport?: (getter: () => { content: string; filename: string }) => void
}

export const JsonDiffPanel: React.FC<JsonDiffPanelProps> = ({
  currentInput,
  importSeq = 0,
  clearSeq = 0,
  onRegisterExport,
}) => {
  const { t } = useTranslation()
  const [prevImportSeq, setPrevImportSeq] = useState(importSeq)
  const [prevClearSeq, setPrevClearSeq] = useState(clearSeq)
  const [leftJson, setLeftJson] = useState(importSeq > 0 ? currentInput : DEFAULT_DIFF_LEFT)
  const [rightJson, setRightJson] = useState(DEFAULT_DIFF_RIGHT)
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
        <Button icon={<SwapOutlined />} onClick={handleSwap}>{t('jf.swapSides')}</Button>
        <Button onClick={() => setLeftJson(currentInput)} disabled={!currentInput.trim()}>
          {t('jf.loadOriginal')}
        </Button>
        <Space size="small">
          <Switch checked={ignoreKeyOrder} onChange={setIgnoreKeyOrder} aria-label="Ignore Key Order" />
          <Text>{t('jf.ignoreKeyOrder')}</Text>
        </Space>
        <Segmented
          value={layout}
          onChange={(v) => setLayout(v as DiffLayout)}
          options={[
            { label: t('jf.inlineDiff'), value: 'inline' },
            { label: t('jf.sideBySide'), value: 'side-by-side' },
          ]}
        />
      </Space>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title={<Text strong>{t('jf.originalJson')}</Text>} className="editor-card">
            <JsonCodeEditor value={leftJson} onChange={setLeftJson} height="220px" placeholder={t('jf.pasteOriginal')} />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title={<Text strong>{t('jf.modifiedJson')}</Text>} className="editor-card">
            <JsonCodeEditor value={rightJson} onChange={setRightJson} height="220px" placeholder={t('jf.pasteModified')} />
          </Card>
        </Col>
      </Row>

      {!diffResult.valid && diffResult.error && (
        <Alert type="error" showIcon message={t('jf.cannotCompare')} description={diffResult.error} />
      )}

      {diffResult.valid && <JsonDiffResultCard diffResult={diffResult} layout={layout} />}
    </Space>
  )
}
