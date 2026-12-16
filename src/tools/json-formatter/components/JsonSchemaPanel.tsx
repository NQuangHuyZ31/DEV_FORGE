import React, { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Card, Col, List, Row, Space, Tag, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { validateWithSchema } from '../utils/jsonSchema'
import { JsonCodeEditor } from './JsonCodeEditor'
import { DEFAULT_JSON_SCHEMA } from '../configs/defaultSchema'

const { Text } = Typography

export interface JsonSchemaPanelProps {
  currentInput: string
  clearSeq?: number
  onRegisterExport?: (getter: () => { content: string; filename: string }) => void
}

export const JsonSchemaPanel: React.FC<JsonSchemaPanelProps> = ({ currentInput, clearSeq = 0, onRegisterExport }) => {
  const { t } = useTranslation()
  const [prevClearSeq, setPrevClearSeq] = useState(clearSeq)
  const [payloadJson, setPayloadJson] = useState<string>(currentInput)
  const [schemaJson, setSchemaJson] = useState<string>(DEFAULT_JSON_SCHEMA)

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
          {t('jf.useAsPayload')}
        </Button>
        <Button onClick={() => setSchemaJson(DEFAULT_JSON_SCHEMA)}>{t('jf.resetSchema')}</Button>
      </Space>

      {result.error ? (
        <Alert type="error" showIcon message={t('jf.validationError')} description={result.error} />
      ) : result.valid ? (
        <Alert type="success" showIcon message={t('jf.schemaPassed')} description={t('jf.schemaPassedDesc')} />
      ) : (
        <Alert
          type="error"
          showIcon
          message={t('jf.schemaFailed', { count: result.issues.length })}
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
          <Card title={<Text strong>{t('jf.jsonPayload')}</Text>} className="editor-card">
            <JsonCodeEditor value={payloadJson} onChange={setPayloadJson} placeholder={t('jf.pastePayload')} />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title={<Text strong>{t('jf.jsonSchema')}</Text>} className="editor-card">
            <JsonCodeEditor value={schemaJson} onChange={setSchemaJson} placeholder={t('jf.pasteSchema')} />
          </Card>
        </Col>
      </Row>
    </Space>
  )
}
