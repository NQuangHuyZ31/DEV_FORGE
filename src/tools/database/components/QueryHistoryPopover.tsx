import React from 'react'
import { Button, Empty, List, Popover, Space, Tag, Typography } from 'antd'
import { DeleteOutlined, HistoryOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { QueryHistoryEntry } from '../utils/sqlHelpers'

const { Text } = Typography

export interface QueryHistoryPopoverProps {
  history: QueryHistoryEntry[]
  onSelect: (sql: string) => void
  onClear: () => void
}

export const QueryHistoryPopover: React.FC<QueryHistoryPopoverProps> = ({ history, onSelect, onClear }) => {
  const { t } = useTranslation()

  const content = (
    <div className="w-80 max-h-72 overflow-y-auto">
      {history.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('dbStudio.noHistory')} />
      ) : (
        <List
          size="small"
          dataSource={history}
          renderItem={(item) => (
            <List.Item
              className="cursor-pointer hover:bg-blue-500/10 rounded px-2"
              onClick={() => onSelect(item.sql)}
            >
              <div className="w-full min-w-0">
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <Space size={4}>
                    <Tag color={item.ok ? 'green' : 'red'} className="!m-0 !text-[10px]">{item.driver.toUpperCase()}</Tag>
                    {item.durationMs !== undefined && <Text type="secondary" className="text-[10px]">{item.durationMs}ms</Text>}
                  </Space>
                  <Text type="secondary" className="text-[10px]">{new Date(item.at).toLocaleTimeString()}</Text>
                </div>
                <Text code ellipsis className="!text-[11px] block w-full">{item.sql}</Text>
              </div>
            </List.Item>
          )}
        />
      )}
    </div>
  )

  return (
    <Popover
      trigger="click"
      placement="bottomRight"
      title={
        <div className="flex items-center justify-between">
          <span>{t('dbStudio.historyTitle')}</span>
          {history.length > 0 && (
            <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={onClear}>
              {t('dbStudio.clearHistory')}
            </Button>
          )}
        </div>
      }
      content={content}
    >
      <Button size="small" icon={<HistoryOutlined />}>{t('dbStudio.historyBtn')} ({history.length})</Button>
    </Popover>
  )
}
