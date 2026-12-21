import React, { useCallback, useEffect, useState } from 'react'
import { Button, Card, Empty, Popconfirm, Row, Select, Space, Spin, Typography, message } from 'antd'
import { CheckSquareOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useAppDispatch, useAppSelector } from '@/core/store/hooks'
import { downloadBlob } from '@/core/utils/file'
import type { CloudStorageProvider } from '@/core/types/integration'
import { useCloudStorageProviders } from '../hooks/useCloudStorageProviders'
import type { SavedCloudImageItem } from '../services/cloudStorageApi'
import {
  setFilterProvider,
  setSelectedIds,
  toggleSelectedId,
  toggleSelectMode,
} from '../store/cloudGallerySlice'
import {
  bulkDeleteCloudImages,
  deleteCloudImage,
  fetchCloudImages,
} from '../store/cloudGalleryThunks'
import { DirectCloudUploadCard } from './DirectCloudUploadCard'
import { SavedCloudImageCard } from './SavedCloudImageCard'

const { Text } = Typography

export const SavedCloudImagesPanel: React.FC = () => {
  const { t } = useTranslation()
  const dispatch = useAppDispatch()
  const { isAuthenticated, providers } = useCloudStorageProviders()
  const gallery = useAppSelector((s) => s.cloudGallery)
  const [downloadingId, setDownloadingId] = useState<number | null>(null)

  const images = gallery?.images ?? []
  const filterProvider = gallery?.filterProvider ?? 'all'
  const loading = gallery?.loading ?? false
  const bulkDeleting = gallery?.bulkDeleting ?? false
  const selectMode = gallery?.selectMode ?? false
  const selectedIds = gallery?.selectedIds ?? []

  const loadImages = useCallback(async () => {
    if (!isAuthenticated) return
    await dispatch(fetchCloudImages(filterProvider === 'all' ? undefined : filterProvider))
  }, [dispatch, filterProvider, isAuthenticated])

  useEffect(() => {
    if (!isAuthenticated) return
    void dispatch(fetchCloudImages(filterProvider === 'all' ? undefined : filterProvider))
  }, [dispatch, filterProvider, isAuthenticated])

  const handleDelete = async (id: number) => {
    const res = await dispatch(deleteCloudImage(id))
    if (deleteCloudImage.fulfilled.match(res)) message.success(t('imageStudio.deleteCloudSuccess'))
    else message.error(t('imageStudio.deleteCloudError'))
  }

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return
    const res = await dispatch(bulkDeleteCloudImages(selectedIds))
    if (bulkDeleteCloudImages.fulfilled.match(res)) {
      message.success(t('imageStudio.bulkDeleteSuccess', { count: res.payload.deletedCount }))
    } else {
      message.error(t('imageStudio.deleteCloudError'))
    }
  }

  const handleDownload = async (item: SavedCloudImageItem) => {
    setDownloadingId(item.id)
    try {
      const res = await fetch(item.url)
      if (!res.ok) throw new Error('Download failed')
      const blob = await res.blob()
      downloadBlob(blob, item.filename, blob.type || item.mime_type)
    } catch {
      window.open(item.url, '_blank', 'noopener,noreferrer')
    } finally {
      setDownloadingId(null)
    }
  }

  const allSelected = images.length > 0 && selectedIds.length === images.length

  return (
    <Space orientation="vertical" style={{ width: '100%' }} size="large" className="mt-4">
      <DirectCloudUploadCard providers={providers} onUploaded={loadImages} />
      <Card
        title={<Text strong>{t('imageStudio.savedGalleryTitle')} ({images.length})</Text>}
        extra={
          <Space wrap>
            {images.length > 0 && (
              <Button size="small" type={selectMode ? 'primary' : 'default'} icon={<CheckSquareOutlined />} onClick={() => dispatch(toggleSelectMode())}>
                {selectMode ? t('imageStudio.cancelSelectBtn') : t('imageStudio.selectMultipleBtn')}
              </Button>
            )}
            <Select
              size="small"
              value={filterProvider}
              onChange={(v: 'all' | CloudStorageProvider) => dispatch(setFilterProvider(v))}
              style={{ width: 130 }}
              options={[{ value: 'all', label: t('imageStudio.filterAll') }, { value: 'aws_s3', label: 'AWS S3' }, { value: 'cloudinary', label: 'Cloudinary' }]}
            />
            <Button size="small" icon={<ReloadOutlined spin={loading} />} onClick={() => void loadImages()}>
              {t('imageStudio.refreshBtn')}
            </Button>
          </Space>
        }
      >
        {selectMode && images.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-500/30 bg-blue-500/5 px-3 py-2">
            <Space>
              <Button size="small" onClick={() => dispatch(setSelectedIds(allSelected ? [] : images.map((img) => img.id)))}>
                {allSelected ? t('imageStudio.deselectAllBtn') : t('imageStudio.selectAllBtn')}
              </Button>
              <Text type="secondary" className="text-xs">{t('imageStudio.selectedCountLabel', { count: selectedIds.length })}</Text>
            </Space>
            <Popconfirm title={t('imageStudio.confirmBulkDelete', { count: selectedIds.length })} disabled={selectedIds.length === 0} onConfirm={() => void handleBulkDelete()}>
              <Button size="small" danger type="primary" icon={<DeleteOutlined />} loading={bulkDeleting} disabled={selectedIds.length === 0}>
                {t('imageStudio.deleteSelectedBtn', { count: selectedIds.length })}
              </Button>
            </Popconfirm>
          </div>
        )}
        <Spin spinning={loading || bulkDeleting}>
          {images.length === 0 ? <Empty description={t('imageStudio.noSavedImages')} /> : (
            <Row gutter={[16, 16]}>
              {images.map((item) => (
                <SavedCloudImageCard
                  key={item.id}
                  item={item}
                  selectable={selectMode}
                  selected={selectedIds.includes(item.id)}
                  downloading={downloadingId === item.id}
                  onToggleSelect={(id) => dispatch(toggleSelectedId(id))}
                  onDownload={(img) => void handleDownload(img)}
                  onDelete={(id) => void handleDelete(id)}
                />
              ))}
            </Row>
          )}
        </Spin>
      </Card>
    </Space>
  )
}
