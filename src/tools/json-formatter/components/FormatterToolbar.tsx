import React from 'react'
import { Button, Radio, Space, Switch, Typography } from 'antd'
import { CheckCircleOutlined, CodeOutlined, DownloadOutlined, UploadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { IndentOption } from '@/core/utils/json'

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
}) => {
  const { t } = useTranslation()
  return (
  <div style={{ margin: '12px 0 16px' }}>
    <Space wrap size="middle">
      <Text strong>{t('jf.indentationLabel')}</Text>
      <Radio.Group value={indent} onChange={(e) => onIndentChange(e.target.value as IndentOption)}>
        <Radio.Button value={2}>{t('jf.spaces2')}</Radio.Button>
        <Radio.Button value={4}>{t('jf.spaces4')}</Radio.Button>
        <Radio.Button value="minified">{t('jf.minifyCompact')}</Radio.Button>
      </Radio.Group>
      <Button type="primary" icon={<CodeOutlined />} onClick={onFormat}>
        {t('jf.formatJsonBtn')}
      </Button>
      <Button icon={<CheckCircleOutlined />} onClick={onValidate}>
        {t('jf.validateSyntaxBtn')}
      </Button>
      <Space size="small">
        <Switch checked={autoFormat} onChange={onAutoFormatChange} aria-label="Auto-format" />
        <Text>{t('jf.autoFormat')}</Text>
      </Space>
      <Button icon={<UploadOutlined />} onClick={onTriggerImport}>
        {t('jf.importJsonBtn')}
      </Button>
      <Button icon={<DownloadOutlined />} onClick={onExportFile} disabled={!canExport}>
        {t('jf.exportJsonBtn')}
      </Button>
    </Space>
  </div>
  )
}
