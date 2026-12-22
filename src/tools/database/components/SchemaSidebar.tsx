import React from 'react'
import { Button, Card, Empty, Skeleton, Space, Tag, Tooltip, Typography } from 'antd'
import { PlayCircleOutlined, ReloadOutlined, TableOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { DbColumnItem, DbTableItem } from '../types/database'

const { Text } = Typography

export interface SchemaSidebarProps {
  tables: DbTableItem[]
  selectedTable: string | null
  columns: DbColumnItem[]
  loading: boolean
  onRefresh: () => void
  onSelectTable: (name: string) => void
  onQuickSelect: (tableName: string) => void
}

export const SchemaSidebar: React.FC<SchemaSidebarProps> = ({
  tables,
  selectedTable,
  columns,
  loading,
  onRefresh,
  onSelectTable,
  onQuickSelect,
}) => {
  const { t } = useTranslation()

  return (
    <Card
      size="small"
      title={t('dbStudio.tablesTitle', { count: tables.length })}
      extra={<Button size="small" icon={<ReloadOutlined />} onClick={onRefresh} />}
    >
      {loading ? (
        <Skeleton active paragraph={{ rows: 5 }} />
      ) : tables.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('dbStudio.noTables')} />
      ) : (
        <div className="flex flex-col gap-1 max-h-[420px] overflow-y-auto pr-1">
          {tables.map((tbl) => {
            const active = tbl.name === selectedTable
            return (
              <div key={tbl.name} className="rounded border border-black/10 dark:border-white/10">
                <div
                  onClick={() => onSelectTable(tbl.name)}
                  className={`flex items-center justify-between gap-2 px-2 py-1.5 cursor-pointer text-xs ${
                    active ? 'bg-blue-500/15 font-semibold' : ''
                  }`}
                >
                  <Space size={6} className="min-w-0">
                    <TableOutlined />
                    <Text className="truncate text-xs font-mono">{tbl.name}</Text>
                  </Space>
                  <Tooltip title="SELECT * LIMIT 50">
                    <Button
                      size="small"
                      type="text"
                      icon={<PlayCircleOutlined />}
                      onClick={(e) => { e.stopPropagation(); onQuickSelect(tbl.name) }}
                    />
                  </Tooltip>
                </div>
                {active && columns.length > 0 && (
                  <div className="px-2 pb-2 pt-1 flex flex-col gap-1 border-t border-black/10 dark:border-white/10">
                    {columns.map((col) => (
                      <div key={col.name} className="flex items-center justify-between gap-1 text-[11px]">
                        <Text code className="!text-[11px] truncate">{col.name}</Text>
                        <Tag className="!m-0 !text-[10px]">{col.data_type}</Tag>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}
