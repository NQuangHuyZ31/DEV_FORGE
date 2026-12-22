import React, { useMemo } from 'react'
import { Button, Card, Empty, Space, Tag, Typography } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { ResponsiveTable } from '@/core/components/common/ResponsiveTable'
import { downloadBlob } from '@/core/utils/file'
import type { DbQueryResult } from '../types/database'

const { Text } = Typography

export interface QueryResultTableProps {
  result: DbQueryResult | null
  loading: boolean
}

function toCsv(columns: string[], rows: Array<Record<string, unknown>>): string {
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return [columns.map(esc).join(','), ...rows.map((r) => columns.map((c) => esc(r[c])).join(','))].join('\n')
}

export const QueryResultTable: React.FC<QueryResultTableProps> = ({ result, loading }) => {
  const { t } = useTranslation()

  const indexedRows = useMemo(
    () => (result?.rows ?? []).map((row, idx) => ({ __dfKey: String(idx), ...row })),
    [result],
  )
  const jsonText = useMemo(() => (result ? JSON.stringify(result.rows, null, 2) : ''), [result])
  const columns = useMemo(
    () =>
      (result?.columns ?? []).map((col) => ({
        title: col,
        dataIndex: col,
        key: col,
        ellipsis: true,
        width: 160,
        render: (val: unknown) => {
          if (val === null || val === undefined) return <Text type="secondary" italic className="text-xs">NULL</Text>
          const text = typeof val === 'object' ? JSON.stringify(val) : String(val)
          return <Text className="text-xs font-mono break-all">{text}</Text>
        },
      })),
    [result],
  )

  return (
    <Card
      size="small"
      title={
        <Space size={8} wrap>
          <span>{t('dbStudio.resultsTitle')}</span>
          {result && (
            <>
              <Tag color="blue" className="!m-0">{result.row_count} {t('dbStudio.rowsLabel')}</Tag>
              <Tag className="!m-0">{result.duration_ms} ms</Tag>
              {result.truncated && <Tag color="orange" className="!m-0">{t('dbStudio.truncatedTag')}</Tag>}
            </>
          )}
        </Space>
      }
      extra={
        result && result.rows.length > 0 && (
          <Space size="small" wrap>
            <CopyButton text={jsonText} size="small" />
            <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(toCsv(result.columns, result.rows), 'query-result.csv', 'text/csv')}>
              CSV
            </Button>
            <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(jsonText, 'query-result.json', 'application/json')}>
              JSON
            </Button>
          </Space>
        )
      }
    >
      {!result ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('dbStudio.noResults')} />
      ) : (
        <ResponsiveTable<Record<string, unknown> & { __dfKey: string }>
          rowKey="__dfKey"
          loading={loading}
          dataSource={indexedRows}
          columns={columns}
          scroll={{ x: Math.max(640, columns.length * 160) }}
          pagination={{ pageSize: 25, hideOnSinglePage: true }}
          renderMobileCard={(row) => (
            <div className="flex flex-col gap-1">
              {result.columns.slice(0, 6).map((col) => (
                <div key={col} className="flex justify-between gap-2 text-xs">
                  <Text type="secondary" className="shrink-0">{col}</Text>
                  <Text className="font-mono break-all text-right">{row[col] === null ? 'NULL' : String(row[col])}</Text>
                </div>
              ))}
            </div>
          )}
        />
      )}
    </Card>
  )
}
