import React from 'react'
import { Alert, Button, Card, Space, Switch, Tag, Typography } from 'antd'
import { FormatPainterOutlined, PlayCircleOutlined, SafetyCertificateOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CodeEditor } from '@/core/components/common/CodeEditor'
import type { DbDriver } from '../types/database'
import { formatSqlText, type QueryHistoryEntry } from '../utils/sqlHelpers'
import { QueryHistoryPopover } from './QueryHistoryPopover'

const { Text } = Typography

export interface QueryEditorPanelProps {
  sql: string
  driver: DbDriver
  allowWrite: boolean
  running: boolean
  error: string | null
  disabled: boolean
  history: QueryHistoryEntry[]
  onSqlChange: (val: string) => void
  onAllowWriteChange: (val: boolean) => void
  onRun: () => void
  onClearHistory: () => void
}

export const QueryEditorPanel: React.FC<QueryEditorPanelProps> = ({
  sql, driver, allowWrite, running, error, disabled, history,
  onSqlChange, onAllowWriteChange, onRun, onClearHistory,
}) => {
  const { t } = useTranslation()

  const handleFormat = () => {
    try {
      onSqlChange(formatSqlText(sql, driver))
    } catch {
      // Keep original SQL if formatter cannot parse partial syntax
    }
  }

  return (
    <Card
      size="small"
      title={
        <Space size={8} wrap>
          <span>{t('dbStudio.sqlEditorTitle')}</span>
          <Tag color={allowWrite ? 'orange' : 'green'} icon={<SafetyCertificateOutlined />} className="!m-0">
            {allowWrite ? t('dbStudio.writeMode') : t('dbStudio.readOnlyMode')}
          </Tag>
        </Space>
      }
      extra={
        <Space size="small" wrap>
          <QueryHistoryPopover history={history} onSelect={onSqlChange} onClear={onClearHistory} />
          <Button size="small" icon={<FormatPainterOutlined />} onClick={handleFormat}>{t('dbStudio.formatSql')}</Button>
          <Space size={4}>
            <Switch size="small" checked={allowWrite} onChange={onAllowWriteChange} />
            <Text className="text-xs">{t('dbStudio.allowWrite')}</Text>
          </Space>
          <Button type="primary" size="small" icon={<PlayCircleOutlined />} loading={running} disabled={disabled} onClick={onRun}>
            {t('dbStudio.runQuery')}
          </Button>
        </Space>
      }
    >
      <Space orientation="vertical" size="small" className="w-full">
        <div
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !disabled && !running) {
              e.preventDefault()
              onRun()
            }
          }}
        >
          <CodeEditor
            value={sql}
            onChange={onSqlChange}
            language="sql"
            enableJsonLint={false}
            height="190px"
            placeholder="SELECT * FROM users LIMIT 50;"
          />
        </div>
        {error && <Alert type="error" showIcon title={error} />}
      </Space>
    </Card>
  )
}
