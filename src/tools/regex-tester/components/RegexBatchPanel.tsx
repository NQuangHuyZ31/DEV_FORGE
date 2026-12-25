import React from 'react'
import { Input, Space, Tag, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import type { RegexBatchLineResult } from '../types/regex'

const { TextArea } = Input
const { Text } = Typography

export interface RegexBatchPanelProps {
  batchInput: string
  onBatchInputChange: (val: string) => void
  results: RegexBatchLineResult[]
}

export const RegexBatchPanel: React.FC<RegexBatchPanelProps> = ({
  batchInput,
  onBatchInputChange,
  results,
}) => {
  const { t } = useTranslation()
  const passedCount = results.filter((r) => r.matched).length

  return (
    <Space orientation="vertical" style={{ width: '100%' }} size="small">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Text type="secondary">{t('regexTester.batchHint')}</Text>
        <Space size="small">
          <Tag color="green">{t('regexTester.matchedCount', { count: passedCount })}</Tag>
          <Tag color="default">{t('regexTester.missedCount', { count: results.length - passedCount })}</Tag>
        </Space>
      </div>
      <TextArea
        rows={5}
        value={batchInput}
        onChange={(e) => onBatchInputChange(e.target.value)}
        placeholder={'user@example.com\ninvalid-email\nadmin@devforge.dev'}
        className="monospace-editor"
      />
      <div className="flex flex-col gap-1.5 max-h-[200px] overflow-y-auto">
        {results.map((item) => (
          <div
            key={item.lineNumber}
            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border border-black/10 dark:border-white/10"
          >
            <Space size="small" className="min-w-0">
              <Text type="secondary">#{item.lineNumber}</Text>
              <Text code className="truncate max-w-[240px]">
                {item.text || t('regexTester.emptyLine')}
              </Text>
            </Space>
            <Tag color={item.matched ? 'success' : 'error'}>
              {item.matched ? t('regexTester.matchBadge', { count: item.matchCount }) : t('regexTester.noMatchBadge')}
            </Tag>
          </div>
        ))}
      </div>
    </Space>
  )
}
