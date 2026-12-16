import React, { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Card, Col, Input, Row, Segmented, Select, Space, Typography } from 'antd'
import { SwapOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { generateCodeFromJson, type CodegenTarget } from '../utils/jsonCodegen'
import { convertDataFormat, type DataFormat } from '../utils/jsonConvert'
import { JsonCodeEditor } from './JsonCodeEditor'
import { JSON_FORMAT_OPTIONS } from '../configs/convertOptions'

const { Text } = Typography
type ConvertMode = 'format' | 'codegen'

export interface JsonConvertPanelProps {
  currentInput: string
  clearSeq?: number
  onRegisterExport?: (getter: () => { content: string; filename: string }) => void
}

export const JsonConvertPanel: React.FC<JsonConvertPanelProps> = ({ currentInput, clearSeq = 0, onRegisterExport }) => {
  const { t } = useTranslation()
  const [prevClearSeq, setPrevClearSeq] = useState(clearSeq)
  const [mode, setMode] = useState<ConvertMode>('format')
  const [sourceText, setSourceText] = useState<string>(currentInput)

  if (clearSeq !== prevClearSeq) {
    setPrevClearSeq(clearSeq)
    if (clearSeq > 0) setSourceText('')
  }
  const [fromFormat, setFromFormat] = useState<DataFormat>('json')
  const [toFormat, setToFormat] = useState<DataFormat>('yaml')
  const [codegenTarget, setCodegenTarget] = useState<CodegenTarget>('typescript')
  const [rootName, setRootName] = useState<string>('RootPayload')

  const formatResult = useMemo(
    () => (mode === 'format' ? convertDataFormat(sourceText, fromFormat, toFormat) : null),
    [mode, sourceText, fromFormat, toFormat],
  )

  const codegenResult = useMemo(
    () => (mode === 'codegen' ? generateCodeFromJson(sourceText, codegenTarget, rootName) : null),
    [mode, sourceText, codegenTarget, rootName],
  )

  const outputText = mode === 'format' ? (formatResult?.result ?? '') : (codegenResult?.code ?? '')
  const errorText = mode === 'format' ? formatResult?.error : codegenResult?.error

  useEffect(() => {
    const ext = mode === 'format' ? toFormat : codegenTarget === 'php' ? 'php' : 'ts'
    const prefix = mode === 'format' ? 'converted' : 'generated'
    onRegisterExport?.(() => ({
      content: outputText || sourceText,
      filename: `${prefix}.${ext}`,
    }))
  }, [codegenTarget, mode, onRegisterExport, outputText, sourceText, toFormat])

  const handleSwapFormats = () => {
    setFromFormat(toFormat)
    setToFormat(fromFormat)
    if (formatResult?.success && formatResult.result) {
      setSourceText(formatResult.result)
    }
  }

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      <Space wrap size="middle">
        <Segmented
          value={mode}
          onChange={(v) => setMode(v as ConvertMode)}
          options={[
            { label: t('jf.dataFormatMode'), value: 'format' },
            { label: t('jf.codegenMode'), value: 'codegen' },
          ]}
        />
        <Button onClick={() => setSourceText(currentInput)} disabled={!currentInput.trim()}>
          {t('jf.useCurrentInput')}
        </Button>
      </Space>

      {mode === 'format' ? (
        <Space wrap size="small">
          <Text strong>{t('jf.from')}</Text>
          <Select value={fromFormat} onChange={setFromFormat} options={JSON_FORMAT_OPTIONS} style={{ width: 110 }} />
          <Button icon={<SwapOutlined />} onClick={handleSwapFormats} aria-label="Swap formats" />
          <Text strong>{t('jf.to')}</Text>
          <Select value={toFormat} onChange={setToFormat} options={JSON_FORMAT_OPTIONS} style={{ width: 110 }} />
        </Space>
      ) : (
        <Space wrap size="small">
          <Text strong>{t('jf.target')}</Text>
          <Segmented
            value={codegenTarget}
            onChange={(v) => setCodegenTarget(v as CodegenTarget)}
            options={[
              { label: 'TypeScript', value: 'typescript' },
              { label: 'Zod Schema', value: 'zod' },
              { label: 'PHP 8.3+ DTO', value: 'php' },
            ]}
          />
          <Input
            value={rootName}
            onChange={(e) => setRootName(e.target.value)}
            placeholder={t('jf.rootType')}
            style={{ width: 180 }}
          />
        </Space>
      )}

      {errorText && <Alert type="error" showIcon message={t('jf.conversionError')} description={errorText} />}

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title={<Text strong>{t('jf.source')} ({mode === 'format' ? fromFormat.toUpperCase() : 'JSON'})</Text>} className="editor-card">
            <JsonCodeEditor
              value={sourceText}
              onChange={setSourceText}
              enableJsonLint={mode === 'codegen' || fromFormat === 'json'}
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            title={<Text strong>Generated Output</Text>}
            extra={<CopyButton text={outputText} size="small" />}
            className="editor-card"
          >
            <JsonCodeEditor value={outputText} readOnly enableJsonLint={false} />
          </Card>
        </Col>
      </Row>
    </Space>
  )
}
