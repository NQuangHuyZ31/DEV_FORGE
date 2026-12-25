import React, { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Card, Col, Input, Row, Space, Tag, Typography } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { runJsonPathQuery } from '../utils/jsonQuery'
import { JsonCodeEditor } from './JsonCodeEditor'
import { JSON_QUERY_PRESETS } from '../configs/queryExamples'

const { Text } = Typography

export interface JsonQueryPanelProps {
  currentInput: string
  clearSeq?: number
  onRegisterExport?: (getter: () => { content: string; filename: string }) => void
}

export const JsonQueryPanel: React.FC<JsonQueryPanelProps> = ({ currentInput, clearSeq = 0, onRegisterExport }) => {
  const { t } = useTranslation()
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
    <Space orientation="vertical" style={{ width: '100%' }} size="middle">
      <Space.Compact style={{ width: '100%' }}>
        <Input
          prefix={<SearchOutlined />}
          value={expression}
          onChange={(e) => setExpression(e.target.value)}
          placeholder={t('jf.queryExpr')}
          allowClear
        />
        <Button onClick={() => setSourceJson(currentInput)} disabled={!currentInput.trim()}>
          {t('jf.useCurrentInput')}
        </Button>
      </Space.Compact>

      <Space wrap size="small">
        <Text type="secondary">{t('jf.presets')}</Text>
        {JSON_QUERY_PRESETS.map((preset) => (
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
        <Alert type="error" showIcon title={t('jf.queryError')} description={result.error} />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title={<Text strong>{t('jf.sourceJson')}</Text>} className="editor-card">
            <JsonCodeEditor value={sourceJson} onChange={setSourceJson} placeholder={t('jf.pasteQuery')} />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            title={
              <Space>
                <Text strong>{t('jf.queryMatches')}</Text>
                {result.success && <Tag color="blue">{t('jf.matchedCount', { count: result.count })}</Tag>}
              </Space>
            }
            extra={<CopyButton text={result.formatted} size="small" />}
            className="editor-card"
          >
            <JsonCodeEditor
              value={result.formatted}
              readOnly
              enableJsonLint={false}
              placeholder={t('jf.queryPlaceholder')}
            />
          </Card>
        </Col>
      </Row>
    </Space>
  )
}
