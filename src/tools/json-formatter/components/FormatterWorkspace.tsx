import React from 'react'
import { Alert, Button, Card, Col, Dropdown, Radio, Row, Segmented, Space, Switch, Typography } from 'antd'
import {
  ApartmentOutlined,
  CheckCircleOutlined,
  CodeOutlined,
  SortAscendingOutlined,
  ToolOutlined,
} from '@ant-design/icons'
import { CopyButton } from '@/core/components/common/CopyButton'
import { useTranslation } from 'react-i18next'
import type { IndentOption } from '@/core/utils/json'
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
}

export const FormatterWorkspace: React.FC<FormatterWorkspaceProps> = (props) => {
  const { t } = useTranslation()
  return (
    <>
      <div style={{ margin: '12px 0 16px' }}>
        <Space wrap size="small">
          <Radio.Group value={props.indent} onChange={(e) => props.onIndentChange(e.target.value as IndentOption)}>
            <Radio.Button value={2}>{t('jf.spaces2')}</Radio.Button>
            <Radio.Button value={4}>{t('jf.spaces4')}</Radio.Button>
            <Radio.Button value="minified">{t('jf.minify')}</Radio.Button>
          </Radio.Group>
          <Button type="primary" icon={<CodeOutlined />} onClick={props.onFormat}>{t('jf.format')}</Button>
          <Button icon={<CheckCircleOutlined />} onClick={props.onValidate}>{t('jf.validate')}</Button>
          <Button icon={<ToolOutlined />} onClick={props.onRepair}>{t('jf.autoRepair')}</Button>
          <Dropdown
            menu={{
              items: [
                { key: 'asc', label: t('jf.sortAsc'), onClick: () => props.onSortKeys('asc') },
                { key: 'desc', label: t('jf.sortDesc'), onClick: () => props.onSortKeys('desc') },
                { type: 'divider' },
                { key: 'escape', label: t('jf.escapeJson'), onClick: () => props.onEscape() },
                { key: 'unescape', label: t('jf.unescapeJson'), onClick: () => props.onUnescape() },
              ],
            }}
          >
            <Button icon={<SortAscendingOutlined />}>{t('jf.transform')}</Button>
          </Dropdown>
          <Space size="small">
            <Switch checked={props.autoFormat} onChange={props.onAutoFormatChange} aria-label="Auto-format" />
            <Text>{t('jf.autoFormat')}</Text>
          </Space>
        </Space>
      </div>

      {props.errorInfo && (
        <Alert
          type="error"
          showIcon
          message={t('jf.syntaxError')}
          description={
            <div>
              <Text>{props.errorInfo.message}</Text>
              {props.errorInfo.line && (
                <div style={{ marginTop: 4 }}>
                  <Text type="secondary">{t('jf.errorLoc', { line: props.errorInfo.line, col: props.errorInfo.column })}</Text>
                </div>
              )}
            </div>
          }
          style={{ marginBottom: 16 }}
        />
      )}

      {props.isValid === true && !props.errorInfo && (
        <Alert type="success" showIcon message={t('jf.validTitle')} description={t('jf.validDesc')} style={{ marginBottom: 16 }} />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title={<Space><Text strong>{t('jf.inputJson')}</Text><Text type="secondary" style={{ fontSize: 12 }}>({t('jf.chars', { count: props.input.length })})</Text></Space>}
            extra={<Button size="small" onClick={props.onUseFormattedAsInput} disabled={!props.output}>{t('jf.useFormatted')}</Button>}
            className="editor-card"
          >
            <JsonCodeEditor value={props.input} onChange={props.onInputChange} placeholder={t('jf.pasteRaw')} ariaLabel={t('jf.inputJson')} />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            title={<Space><Text strong>{t('jf.formattedResult')}</Text>{props.output && <Text type="secondary" style={{ fontSize: 12 }}>({t('jf.chars', { count: props.output.length })})</Text>}</Space>}
            extra={
              <Space size="small">
                <Segmented
                  size="small"
                  value={props.viewMode}
                  onChange={(val) => props.onViewModeChange(val as FormatterViewMode)}
                  options={[
                    { label: t('jf.code'), value: 'code', icon: <CodeOutlined /> },
                    { label: t('jf.tree'), value: 'tree', icon: <ApartmentOutlined /> },
                  ]}
                />
                <CopyButton text={props.output} size="small" />
              </Space>
            }
            className="editor-card"
          >
            {props.viewMode === 'code' ? (
              <JsonCodeEditor value={props.output} readOnly enableJsonLint={false} placeholder={t('jf.outputPlaceholder')} ariaLabel={t('jf.formattedResult')} />
            ) : (
              <JsonTreePanel jsonText={props.output || props.input} />
            )}
          </Card>
        </Col>
      </Row>
    </>
  )
}
