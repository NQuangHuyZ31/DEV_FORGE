import React from 'react'
import { Alert, Button, Card, Space, Switch, Tag, Typography } from 'antd'
import { PlayCircleOutlined, SafetyCertificateOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CodeEditor } from '@/core/components/common/CodeEditor'

const { Text } = Typography

export interface QueryEditorPanelProps {
  sql: string
  allowWrite: boolean
  running: boolean
  error: string | null
  disabled: boolean
  onSqlChange: (val: string) => void
  onAllowWriteChange: (val: boolean) => void
  onRun: () => void
}

export const QueryEditorPanel: React.FC<QueryEditorPanelProps> = ({
  sql,
  allowWrite,
  running,
  error,
  disabled,
  onSqlChange,
  onAllowWriteChange,
  onRun,
}) => {
  const { t } = useTranslation()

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
            language="text"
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
