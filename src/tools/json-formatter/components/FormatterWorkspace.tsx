import React, { useRef } from 'react'
import { Alert, Button, Card, Col, Dropdown, Radio, Row, Segmented, Space, Switch, Typography } from 'antd'
import {
  ApartmentOutlined,
  CheckCircleOutlined,
  CodeOutlined,
  DownloadOutlined,
  SortAscendingOutlined,
  ToolOutlined,
  UploadOutlined,
} from '@ant-design/icons'
import { CopyButton } from '@/components/common/CopyButton'
import type { IndentOption } from '@/utils/json'
import type { FormatterViewMode, JsonErrorInfo } from '../hooks/useJsonFormatter'
import type { SortDirection } from '../utils/jsonTransform'
import { JsonCodeEditor } from './JsonCodeEditor'
import { JsonTreePanel } from './JsonTreePanel'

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
  onRepair: () => void
  onSortKeys: (direction: SortDirection) => void
  onEscape: () => void
  onUnescape: () => void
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

      <div style={{ margin: '12px 0 16px' }}>
        <Space wrap size="small">
          <Radio.Group value={props.indent} onChange={(e) => props.onIndentChange(e.target.value as IndentOption)}>
            <Radio.Button value={2}>2 Spaces</Radio.Button>
            <Radio.Button value={4}>4 Spaces</Radio.Button>
            <Radio.Button value="minified">Minify</Radio.Button>
          </Radio.Group>
          <Button type="primary" icon={<CodeOutlined />} onClick={props.onFormat}>Format</Button>
          <Button icon={<CheckCircleOutlined />} onClick={props.onValidate}>Validate</Button>
          <Button icon={<ToolOutlined />} onClick={props.onRepair}>Auto-Repair</Button>
          <Dropdown
            menu={{
              items: [
                { key: 'asc', label: 'Sort Keys (A–Z)', onClick: () => props.onSortKeys('asc') },
                { key: 'desc', label: 'Sort Keys (Z–A)', onClick: () => props.onSortKeys('desc') },
                { type: 'divider' },
                { key: 'escape', label: 'Escape JSON String', onClick: props.onEscape },
                { key: 'unescape', label: 'Unescape JSON String', onClick: props.onUnescape },
              ],
            }}
          >
            <Button icon={<SortAscendingOutlined />}>Transform</Button>
          </Dropdown>
          <Space size="small">
            <Switch checked={props.autoFormat} onChange={props.onAutoFormatChange} aria-label="Auto-format" />
            <Text>Auto-format</Text>
          </Space>
          <Button icon={<UploadOutlined />} onClick={() => fileInputRef.current?.click()}>Import .json</Button>
          <Button icon={<DownloadOutlined />} onClick={props.onExportFile} disabled={!props.output && !props.input.trim()}>
            Export .json
          </Button>
        </Space>
      </div>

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
        <Alert type="success" showIcon message="Valid JSON" description="The JSON syntax is completely valid and follows RFC 8259." style={{ marginBottom: 16 }} />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title={<Space><Text strong>Input JSON</Text><Text type="secondary" style={{ fontSize: 12 }}>({props.input.length} chars)</Text></Space>}
            extra={<Button size="small" onClick={props.onUseFormattedAsInput} disabled={!props.output}>Use Formatted as Input</Button>}
            className="editor-card"
          >
            <JsonCodeEditor value={props.input} onChange={props.onInputChange} placeholder="Paste raw JSON here..." />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            title={<Space><Text strong>Formatted Result</Text>{props.output && <Text type="secondary" style={{ fontSize: 12 }}>({props.output.length} chars)</Text>}</Space>}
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
              <JsonCodeEditor value={props.output} readOnly enableJsonLint={false} placeholder="Formatted output will appear here..." />
            ) : (
              <JsonTreePanel jsonText={props.output || props.input} />
            )}
          </Card>
        </Col>
      </Row>
    </>
  )
}
