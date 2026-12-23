import React, { useMemo, useState } from 'react'
import { Button, Card, Empty, Input, Modal, Space, Tag, Typography } from 'antd'
import { DownloadOutlined, SearchOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { ResponsiveTable } from '@/core/components/common/ResponsiveTable'
import { downloadBlob } from '@/core/utils/file'
import type { DbQueryResult } from '../types/database'
import { toCsvSafe, toSqlInserts } from '../utils/sqlHelpers'

const { Text } = Typography

export interface QueryResultTableProps {
  result: DbQueryResult | null
  tableName?: string | null
  loading: boolean
}

export const QueryResultTable: React.FC<QueryResultTableProps> = ({ result, tableName, loading }) => {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const [cellModal, setCellModal] = useState<{ col: string; text: string } | null>(null)

  const filteredRows = useMemo(() => {
    const rows = (result?.rows ?? []).map((row, idx) => ({ __dfKey: String(idx), ...row }))
    const q = search.trim().toLowerCase()
    if (!q || !result) return rows
    return rows.filter((r) => result.columns.some((c) => String((r as Record<string, unknown>)[c] ?? '').toLowerCase().includes(q)))
  }, [result, search])

  const jsonText = useMemo(() => (result ? JSON.stringify(result.rows, null, 2) : ''), [result])
  const columns = useMemo(
    () =>
      (result?.columns ?? []).map((col) => ({
        title: col, dataIndex: col, key: col, ellipsis: true, width: 160,
        render: (val: unknown) => {
          if (val === null || val === undefined) return <Text type="secondary" italic className="text-xs">NULL</Text>
          const raw = typeof val === 'object' ? JSON.stringify(val, null, 2) : String(val)
          const flat = typeof val === 'object' ? JSON.stringify(val) : String(val)
          return (
            <Text className="text-xs font-mono cursor-pointer hover:underline" onClick={() => setCellModal({ col, text: raw })}>
              {flat}
            </Text>
          )
        },
      })),
    [result],
  )

  return (
    <>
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
              <Input size="small" allowClear prefix={<SearchOutlined />} placeholder={t('dbStudio.filterRows')} value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 160 }} />
              <CopyButton text={jsonText} size="small" />
              <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(toCsvSafe(result.columns, result.rows), 'query-result.csv', 'text/csv')}>CSV</Button>
              <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(jsonText, 'query-result.json', 'application/json')}>JSON</Button>
              <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(toSqlInserts(tableName || 'exported_table', result.columns, result.rows), 'query-result.sql', 'text/sql')}>{t('dbStudio.exportSql')}</Button>
            </Space>
          )
        }
      >
        {!result ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('dbStudio.noResults')} />
        ) : (
          <ResponsiveTable<Record<string, unknown> & { __dfKey: string }>
            rowKey="__dfKey" loading={loading} dataSource={filteredRows} columns={columns}
            scroll={{ x: Math.max(640, columns.length * 160) }} pagination={{ pageSize: 25, hideOnSinglePage: true }}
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
      <Modal
        open={Boolean(cellModal)} title={cellModal ? `${t('dbStudio.cellInspector')}: ${cellModal.col}` : ''}
        onCancel={() => setCellModal(null)} footer={cellModal ? <CopyButton text={cellModal.text} /> : null}
      >
        <pre className="max-h-96 overflow-auto p-3 rounded bg-black/5 dark:bg-white/5 text-xs font-mono whitespace-pre-wrap break-all">
          {cellModal?.text}
        </pre>
      </Modal>
    </>
  )
}
