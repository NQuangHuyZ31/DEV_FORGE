import React from 'react'
import { Button, Card, Checkbox, Col, Popconfirm, Space, Tag, message } from 'antd'
import { CopyOutlined, DeleteOutlined, DownloadOutlined, ExportOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { CloudStorageProvider } from '@/core/types/integration'
import { copyToClipboard } from '@/core/utils/clipboard'
import { formatBytes } from '@/core/utils/file'
import type { SavedCloudImageItem } from '../services/cloudStorageApi'

const PROVIDER_LABELS: Record<CloudStorageProvider, string> = { aws_s3: 'AWS S3', cloudinary: 'Cloudinary' }

interface SavedCloudImageCardProps {
  item: SavedCloudImageItem
  selectable: boolean
  selected: boolean
  downloading: boolean
  onToggleSelect: (id: number) => void
  onDownload: (item: SavedCloudImageItem) => void
  onDelete: (id: number) => void
}

export const SavedCloudImageCard: React.FC<SavedCloudImageCardProps> = ({
  item,
  selectable,
  selected,
  downloading,
  onToggleSelect,
  onDownload,
  onDelete,
}) => {
  const { t } = useTranslation()

  return (
    <Col xs={24} sm={12} md={8} xl={6} className="flex">
      <Card
        size="small"
        onClick={selectable ? () => onToggleSelect(item.id) : undefined}
        className={`w-full h-full flex flex-col transition-all ${selectable ? 'cursor-pointer' : ''} ${selected ? 'ring-2 ring-blue-500 border-blue-500' : ''}`}
        styles={{ body: { flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' } }}
        cover={
          <div className="relative h-40 w-full overflow-hidden bg-slate-900/20">
            <img src={item.url} alt={item.filename} className="h-full w-full object-cover block" loading="lazy" />
            {selectable && (
              <div
                className="absolute top-2 left-2 z-10 rounded bg-slate-900/75 px-1.5 py-0.5 backdrop-blur-sm"
                onClick={(e) => e.stopPropagation()}
              >
                <Checkbox checked={selected} onChange={() => onToggleSelect(item.id)} />
              </div>
            )}
          </div>
        }
        actions={[
          <Button key="copy" type="text" size="small" icon={<CopyOutlined />} onClick={(e) => { e.stopPropagation(); void copyToClipboard(item.url); message.success(t('imageStudio.urlCopied')) }}>{t('imageStudio.copyUrl')}</Button>,
          <Button key="download" type="text" size="small" icon={<DownloadOutlined />} loading={downloading} onClick={(e) => { e.stopPropagation(); onDownload(item) }} />,
          <Button key="open" type="text" size="small" icon={<ExportOutlined />} onClick={(e) => { e.stopPropagation(); window.open(item.url, '_blank', 'noopener,noreferrer') }} />,
          <Popconfirm key="del" title={t('imageStudio.confirmDeleteCloud')} onConfirm={() => onDelete(item.id)}>
            <Button type="text" danger size="small" icon={<DeleteOutlined />} onClick={(e) => e.stopPropagation()} />
          </Popconfirm>,
        ]}
      >
        <div className="w-full truncate font-semibold mb-1.5" title={item.filename}>{item.filename}</div>
        <Space size={4} wrap>
          <Tag color={item.provider === 'aws_s3' ? 'orange' : 'blue'} className="!m-0">{PROVIDER_LABELS[item.provider]}</Tag>
          {item.width && item.height && <Tag className="!m-0">{item.width}×{item.height}</Tag>}
          <Tag className="!m-0">{formatBytes(item.size_bytes)}</Tag>
        </Space>
      </Card>
    </Col>
  )
}
