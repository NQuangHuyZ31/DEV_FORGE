import React, { useMemo, useState } from 'react'
import { Button, Card, Empty, Input, Skeleton, Space, Tag, Tooltip, Typography } from 'antd'
import { NumberOutlined, PlayCircleOutlined, ReloadOutlined, SearchOutlined, TableOutlined } from '@ant-design/icons'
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
  onQuickCount: (tableName: string) => void
  onInsertColumn: (colName: string) => void
}

export const SchemaSidebar: React.FC<SchemaSidebarProps> = ({
  tables, selectedTable, columns, loading,
  onRefresh, onSelectTable, onQuickSelect, onQuickCount, onInsertColumn,
}) => {
  const { t } = useTranslation()
  const [filter, setFilter] = useState('')

  const visibleTables = useMemo(() => {
    const q = filter.trim().toLowerCase()
    return q ? tables.filter((tbl) => tbl.name.toLowerCase().includes(q)) : tables
  }, [tables, filter])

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
        <Space orientation="vertical" size="small" className="w-full">
          <Input
            size="small" allowClear prefix={<SearchOutlined />}
            placeholder={t('dbStudio.filterTables')} value={filter} onChange={(e) => setFilter(e.target.value)}
          />
          <div className="flex flex-col gap-1 max-h-[420px] overflow-y-auto pr-1">
            {visibleTables.map((tbl) => {
              const active = tbl.name === selectedTable
              return (
                <div key={tbl.name} className="rounded border border-black/10 dark:border-white/10">
                  <div
                    onClick={() => onSelectTable(tbl.name)}
                    className={`flex items-center justify-between gap-1 px-2 py-1.5 cursor-pointer text-xs ${active ? 'bg-blue-500/15 font-semibold' : ''}`}
                  >
                    <Space size={6} className="min-w-0">
                      <TableOutlined />
                      <Text className="truncate text-xs font-mono">{tbl.name}</Text>
                    </Space>
                    <Space size={0} onClick={(e) => e.stopPropagation()}>
                      <Tooltip title="SELECT COUNT(*)">
                        <Button size="small" type="text" icon={<NumberOutlined />} onClick={() => onQuickCount(tbl.name)} />
                      </Tooltip>
                      <Tooltip title="SELECT * LIMIT 50">
                        <Button size="small" type="text" icon={<PlayCircleOutlined />} onClick={() => onQuickSelect(tbl.name)} />
                      </Tooltip>
                    </Space>
                  </div>
                  {active && columns.length > 0 && (
                    <div className="px-2 pb-2 pt-1 flex flex-col gap-1 border-t border-black/10 dark:border-white/10">
                      {columns.map((col) => (
                        <Tooltip key={col.name} title={t('dbStudio.clickColToInsert')}>
                          <div
                            onClick={() => onInsertColumn(col.name)}
                            className="flex items-center justify-between gap-1 text-[11px] cursor-pointer hover:bg-blue-500/10 rounded px-1"
                          >
                            <Text code className="!text-[11px] truncate">{col.name}</Text>
                            <Tag className="!m-0 !text-[10px]">{col.data_type}</Tag>
                          </div>
                        </Tooltip>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </Space>
      )}
    </Card>
  )
}
