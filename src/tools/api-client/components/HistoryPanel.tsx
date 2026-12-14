import React, { useMemo, useState } from 'react'
import { Button, Card, Empty, Input, Space, Tag, Typography } from 'antd'
import { ClearOutlined, PlayCircleOutlined, SearchOutlined } from '@ant-design/icons'
import { HTTP_METHOD_COLORS } from '../configs/httpMethods'
import type { ApiHistoryItem } from '../types/apiClient'

const { Text } = Typography

export interface HistoryPanelProps {
  items: ApiHistoryItem[]
  onLoadHistory: (item: ApiHistoryItem) => void
  onClearHistory: () => void
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({ items, onLoadHistory, onClearHistory }) => {
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return items
    return items.filter((item) => item.url.toLowerCase().includes(q) || item.method.toLowerCase().includes(q))
  }, [items, search])

  return (
    <Card
      title={<Text strong>Request History ({items.length})</Text>}
      extra={
        <Space size="small">
          <Input
            size="small"
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Filter by URL or method..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 220 }}
          />
          <Button size="small" danger icon={<ClearOutlined />} onClick={onClearHistory} disabled={items.length === 0}>
            Clear All
          </Button>
        </Space>
      }
    >
      {filtered.length === 0 ? (
        <Empty description="No request history recorded yet" />
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded border border-black/10 dark:border-white/10"
            >
              <div className="min-w-0">
                <Space size="small" wrap>
                  <Tag color={HTTP_METHOD_COLORS[item.method]}>{item.method}</Tag>
                  {item.status !== undefined && (
                    <Tag color={item.status < 400 ? 'success' : 'error'}>{item.status}</Tag>
                  )}
                  {item.durationMs !== undefined && <Text type="secondary">{item.durationMs} ms</Text>}
                  <Text type="secondary" className="text-xs">
                    {new Date(item.timestamp).toLocaleTimeString()}
                  </Text>
                </Space>
                <div className="text-xs truncate mt-1 monospace-editor">{item.url}</div>
              </div>
              <Button size="small" type="primary" icon={<PlayCircleOutlined />} onClick={() => onLoadHistory(item)}>
                Load
              </Button>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}
