import React from 'react'
import { Button, Card, Input, Space, Table, Tag, Tooltip, Typography, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { CopyOutlined, ExportOutlined, FileOutlined, SearchOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { formatBytes } from '@/core/utils/file'
import { CLOUD_PROVIDER_META } from '../config/providers'
import type { CloudRemoteFile, CloudStorageProvider } from '../types'

const { Text } = Typography

interface Props {
  provider: CloudStorageProvider | undefined
  files: CloudRemoteFile[]
  loading: boolean
  loadingMore: boolean
  nextCursor: string | null
  searchQuery: string
  onSearchChange: (value: string) => void
  onLoadMore: () => void
}

export const CloudOverviewFilesTable: React.FC<Props> = ({
  provider,
  files,
  loading,
  loadingMore,
  nextCursor,
  searchQuery,
  onSearchChange,
  onLoadMore,
}) => {
  const { t } = useTranslation()

  const columns: ColumnsType<CloudRemoteFile> = [
    {
      title: t('cloudExplorer.overviewColName'),
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => a.name.localeCompare(b.name),
      render: (name: string) => (
        <Space size={6}>
          <FileOutlined />
          <Text strong>{name}</Text>
        </Space>
      ),
    },
    {
      title: t('cloudExplorer.overviewColPath'),
      dataIndex: 'object_key',
      key: 'object_key',
      ellipsis: true,
      render: (key: string) => (
        <Text type="secondary" code style={{ fontSize: 12 }}>
          {key}
        </Text>
      ),
    },
    {
      title: t('cloudExplorer.overviewColType'),
      dataIndex: 'mime_type',
      key: 'mime_type',
      width: 150,
      render: (mime: string) => <Tag>{mime}</Tag>,
    },
    {
      title: t('cloudExplorer.overviewColSize'),
      dataIndex: 'size_bytes',
      key: 'size_bytes',
      width: 120,
      sorter: (a, b) => a.size_bytes - b.size_bytes,
      render: (size: number) => formatBytes(size),
    },
    {
      title: t('cloudExplorer.overviewColUpdated'),
      dataIndex: 'updated_at',
      key: 'updated_at',
      width: 170,
      sorter: (a, b) => (a.updated_at ?? '').localeCompare(b.updated_at ?? ''),
      render: (val: string | null) => (val ? new Date(val).toLocaleString() : '—'),
    },
    {
      title: t('cloudExplorer.overviewColActions'),
      key: 'actions',
      width: 100,
      render: (_: unknown, record: CloudRemoteFile) => (
        <Space size={4}>
          <Tooltip title={t('cloudExplorer.overviewCopyUrl')}>
            <Button
              size="small"
              icon={<CopyOutlined />}
              onClick={() => {
                void navigator.clipboard.writeText(record.url)
                void message.success(t('cloudExplorer.overviewCopied'))
              }}
            />
          </Tooltip>
          {record.url ? (
            <Tooltip title={t('cloudExplorer.overviewOpenFile')}>
              <Button size="small" icon={<ExportOutlined />} href={record.url} target="_blank" rel="noreferrer" />
            </Tooltip>
          ) : null}
        </Space>
      ),
    },
  ]

  return (
    <Card
      size="small"
      title={
        <Space wrap style={{ width: '100%', justifyContent: 'space-between' }}>
          <span>
            {provider ? CLOUD_PROVIDER_META[provider].label : ''} ({files.length})
          </span>
          <Input
            allowClear
            size="small"
            prefix={<SearchOutlined />}
            placeholder={t('cloudExplorer.overviewSearchPlaceholder')}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            style={{ width: 260 }}
          />
        </Space>
      }
    >
      <Table<CloudRemoteFile>
        rowKey="object_key"
        loading={loading}
        columns={columns}
        dataSource={files}
        size="small"
        scroll={{ x: 'max-content' }}
        locale={{ emptyText: t('cloudExplorer.overviewNoFiles') }}
        pagination={{ pageSize: 25, showSizeChanger: true, pageSizeOptions: ['25', '50', '100'] }}
      />
      {nextCursor ? (
        <div style={{ marginTop: 12, textAlign: 'center' }}>
          <Button loading={loadingMore} onClick={onLoadMore}>
            {t('cloudExplorer.overviewLoadMore')}
          </Button>
        </div>
      ) : null}
    </Card>
  )
}
