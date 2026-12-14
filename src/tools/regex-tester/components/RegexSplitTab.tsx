import React from 'react'
import { Empty, Space, Tag, Typography } from 'antd'
import { CopyButton } from '@/core/components/common/CopyButton'

const { Text } = Typography

export interface RegexSplitTabProps {
  parts: string[]
  hasPattern: boolean
}

export const RegexSplitTab: React.FC<RegexSplitTabProps> = ({ parts, hasPattern }) => {
  if (!hasPattern) {
    return <Empty description="Enter a regex pattern to preview split segments" />
  }

  if (parts.length === 0) {
    return <Empty description="No split segments produced" />
  }

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="small">
      <div className="flex items-center justify-between gap-2">
        <Text type="secondary">Split segments ({parts.length})</Text>
        <CopyButton text={JSON.stringify(parts, null, 2)} size="small" label="Copy JSON" />
      </div>
      <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
        {parts.map((part, idx) => (
          <div
            key={`${idx}-${part.slice(0, 12)}`}
            className="flex items-center gap-2 p-2 rounded border border-black/10 dark:border-white/10"
          >
            <Tag color="geekblue">[{idx}]</Tag>
            <Text code className="break-all">
              {part === '' ? '(empty string)' : part}
            </Text>
          </div>
        ))}
      </div>
    </Space>
  )
}
