import React from 'react'
import { Button, Radio, Space, Switch, Typography } from 'antd'
import { CheckCircleOutlined, CodeOutlined, DownloadOutlined, UploadOutlined } from '@ant-design/icons'
import type { IndentOption } from '@/tools/json-formatter/utils/json'

const { Text } = Typography

interface FormatterToolbarProps {
  indent: IndentOption
  autoFormat: boolean
  canExport: boolean
  onIndentChange: (indent: IndentOption) => void
  onAutoFormatChange: (enabled: boolean) => void
  onFormat: () => void
  onValidate: () => void
  onTriggerImport: () => void
  onExportFile: () => void
}

export const FormatterToolbar: React.FC<FormatterToolbarProps> = ({
  indent,
  autoFormat,
  canExport,
  onIndentChange,
  onAutoFormatChange,
  onFormat,
  onValidate,
  onTriggerImport,
  onExportFile,
}) => (
  <div style={{ margin: '12px 0 16px' }}>
    <Space wrap size="middle">
      <Text strong>Indentation:</Text>
      <Radio.Group value={indent} onChange={(e) => onIndentChange(e.target.value as IndentOption)}>
        <Radio.Button value={2}>2 Spaces</Radio.Button>
        <Radio.Button value={4}>4 Spaces</Radio.Button>
        <Radio.Button value="minified">Minify / Compact</Radio.Button>
      </Radio.Group>
      <Button type="primary" icon={<CodeOutlined />} onClick={onFormat}>
        Format JSON
      </Button>
      <Button icon={<CheckCircleOutlined />} onClick={onValidate}>
        Validate Syntax
      </Button>
      <Space size="small">
        <Switch checked={autoFormat} onChange={onAutoFormatChange} aria-label="Auto-format" />
        <Text>Auto-format</Text>
      </Space>
      <Button icon={<UploadOutlined />} onClick={onTriggerImport}>
        Import .json
      </Button>
      <Button icon={<DownloadOutlined />} onClick={onExportFile} disabled={!canExport}>
        Export .json
      </Button>
    </Space>
  </div>
)
