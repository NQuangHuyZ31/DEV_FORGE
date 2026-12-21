import React from 'react'
import { Card, Empty, Grid, Space, Spin, Table, type TableProps } from 'antd'

const { useBreakpoint } = Grid

export interface ResponsiveTableProps<T extends object> extends TableProps<T> {
  renderMobileCard: (item: T, index: number) => React.ReactNode
  getMobileKey?: (item: T, index: number) => React.Key
  emptyDescription?: React.ReactNode
  mobileFooter?: React.ReactNode
}

export function ResponsiveTable<T extends object>({
  renderMobileCard,
  getMobileKey,
  emptyDescription,
  mobileFooter,
  dataSource = [],
  loading = false,
  rowKey,
  ...tableProps
}: ResponsiveTableProps<T>) {
  const screens = useBreakpoint()
  const isMobile = screens.md === false

  const resolveKey = (item: T, index: number): React.Key => {
    if (getMobileKey) return getMobileKey(item, index)
    if (typeof rowKey === 'function') return rowKey(item, index)
    if (typeof rowKey === 'string') {
      const value = (item as Record<string, unknown>)[rowKey]
      if (typeof value === 'string' || typeof value === 'number') return value
    }
    return index
  }

  if (isMobile) {
    if (loading) {
      return (
        <div className="py-8 text-center">
          <Spin />
        </div>
      )
    }
    if (dataSource.length === 0) {
      return <Empty description={emptyDescription} />
    }
    return (
      <>
        <Space orientation="vertical" size="small" className="w-full">
          {dataSource.map((item, idx) => (
            <Card key={resolveKey(item, idx)} size="small" className="w-full">
              {renderMobileCard(item, idx)}
            </Card>
          ))}
        </Space>
        {mobileFooter}
      </>
    )
  }

  return (
    <Table<T>
      dataSource={dataSource}
      loading={loading}
      rowKey={rowKey}
      locale={emptyDescription ? { emptyText: emptyDescription } : tableProps.locale}
      {...tableProps}
    />
  )
}
