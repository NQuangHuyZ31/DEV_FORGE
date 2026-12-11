import React, { useRef } from 'react'
import { Alert, Button, Card, Col, Input, Row, Segmented, Space, Typography } from 'antd'
import { ApartmentOutlined, CodeOutlined } from '@ant-design/icons'
import { CopyButton } from '@/components/common/CopyButton'
import type { IndentOption } from '@/utils/json'
import type { FormatterViewMode, JsonErrorInfo } from '../hooks/useJsonFormatter'
import { JsonTreePanel } from './JsonTreePanel'
import { FormatterToolbar } from './FormatterToolbar'

const { TextArea } = Input
const { Text } = Typography

export interface FormatterWorkspaceProps {
  input: string
  output: string
  indent: IndentOption
  autoFormat: boolean
  viewMode: FormatterViewMode
  errorInfo: JsonErrorInfo | null
  isValid: boolean | null
  onInputChange: (value: string) => void
  onUseFormattedAsInput: () => void
  onIndentChange: (indent: IndentOption) => void
  onAutoFormatChange: (enabled: boolean) => void
  onViewModeChange: (mode: FormatterViewMode) => void
  onFormat: () => void
  onValidate: () => void
  onImportFile: (file: File) => Promise<void>
  onExportFile: () => void
}

export const FormatterWorkspace: React.FC<FormatterWorkspaceProps> = (props) => {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      await props.onImportFile(file)
      e.target.value = ''
    }
  }

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        style={{ display: 'none' }}
        onChange={handleFileChange}
        aria-label="Import JSON file"
      />

      <FormatterToolbar
        indent={props.indent}
        autoFormat={props.autoFormat}
        canExport={Boolean(props.output || props.input.trim())}
        onIndentChange={props.onIndentChange}
        onAutoFormatChange={props.onAutoFormatChange}
        onFormat={props.onFormat}
        onValidate={props.onValidate}
        onTriggerImport={() => fileInputRef.current?.click()}
        onExportFile={props.onExportFile}
      />

      {props.errorInfo && (
        <Alert
          type="error"
          showIcon
          message="JSON Syntax Error"
          description={
            <div>
              <Text>{props.errorInfo.message}</Text>
              {props.errorInfo.line && (
                <div style={{ marginTop: 4 }}>
                  <Text type="secondary">Error located near Line {props.errorInfo.line}, Column {props.errorInfo.column}</Text>
                </div>
              )}
            </div>
          }
          style={{ marginBottom: 16 }}
        />
      )}

      {props.isValid === true && !props.errorInfo && (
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
            title={<Space><Text strong>Input JSON</Text><Text type="secondary" style={{ fontSize: 12 }}>({props.input.length} chars)</Text></Space>}
            extra={<Button size="small" onClick={props.onUseFormattedAsInput} disabled={!props.output}>Use Formatted as Input</Button>}
            className="editor-card"
          >
            <TextArea
              value={props.input}
              onChange={(e) => props.onInputChange(e.target.value)}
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
                {props.output && <Text type="secondary" style={{ fontSize: 12 }}>({props.output.length} chars)</Text>}
              </Space>
            }
            extra={
              <Space size="small">
                <Segmented
                  size="small"
                  value={props.viewMode}
                  onChange={(val) => props.onViewModeChange(val as FormatterViewMode)}
                  options={[
                    { label: 'Code', value: 'code', icon: <CodeOutlined /> },
                    { label: 'Tree', value: 'tree', icon: <ApartmentOutlined /> },
                  ]}
                />
                <CopyButton text={props.output} size="small" />
              </Space>
            }
            className="editor-card"
          >
            {props.viewMode === 'code' ? (
              <TextArea value={props.output} readOnly placeholder="Formatted output will appear here..." rows={16} className="monospace-editor" />
            ) : (
              <JsonTreePanel jsonText={props.output || props.input} />
            )}
          </Card>
        </Col>
      </Row>
    </>
  )
}
