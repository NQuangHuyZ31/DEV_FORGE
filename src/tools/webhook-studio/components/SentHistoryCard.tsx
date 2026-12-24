import React from 'react'
import { Button, Card, Empty, List, Space, Tag, Typography } from 'antd'
import { ClearOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { SentHistoryItem } from '../types/webhook'

const { Text } = Typography

export interface SentHistoryCardProps {
  items: SentHistoryItem[]
  onReplayItem: (item: SentHistoryItem) => void
  onClear: () => void
}

export const SentHistoryCard: React.FC<SentHistoryCardProps> = ({ items, onReplayItem, onClear }) => {
  const { t } = useTranslation()

  return (
    <Card
      size="small"
      title={t('webhookStudio.sentHistoryTitle', { count: items.length })}
      extra={items.length > 0 ? <Button size="small" icon={<ClearOutlined />} onClick={onClear} /> : undefined}
    >
      {items.length === 0 ? <Empty description={t('webhookStudio.noSentHistory')} /> : (
        <List
          size="small"
          className="max-h-52 overflow-auto"
          dataSource={items}
          renderItem={(item) => (
            <List.Item onClick={() => onReplayItem(item)} className="cursor-pointer hover:bg-blue-500/10 rounded px-2">
              <div className="flex items-center justify-between w-full gap-2">
                <Space size={6} className="min-w-0 flex-1 overflow-hidden">
                  <Tag color={item.status >= 200 && item.status < 300 ? 'green' : 'orange'} className="!m-0 shrink-0">{item.status}</Tag>
                  <Tag className="!m-0 shrink-0">{item.method}</Tag>
                  <Text className="text-xs font-mono truncate">{item.url}</Text>
                </Space>
                <Text type="secondary" className="text-xs shrink-0">{new Date(item.sentAt).toLocaleTimeString()}</Text>
              </div>
            </List.Item>
          )}
        />
      )}
    </Card>
  )
}
