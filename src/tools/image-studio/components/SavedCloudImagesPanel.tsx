import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Button, Card, Empty, Popconfirm, Row, Select, Space, Spin, Typography, message } from 'antd'
import { CheckSquareOutlined, DeleteOutlined, LinkOutlined, ReloadOutlined } from '@ant-design/icons'
import { isAxiosError } from 'axios'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { downloadBlob } from '@/core/utils/file'
import type { CloudStorageProvider } from '@/tools/integrations/types/integration'
import { IDLE_PROCESS_STATE } from '../configs/imagePresets'
import { useCloudStorageProviders } from '../hooks/useCloudStorageProviders'
import { cloudStorageApi, type SavedCloudImageItem } from '../services/cloudStorageApi'
import { loadImageElement } from '../utils/canvasProcessor'
import { ImageDropzone } from './ImageDropzone'
import { ImageProcessBar, type ImageProcessState } from './ImageProcessBar'
import { SavedCloudImageCard } from './SavedCloudImageCard'

const { Text } = Typography
const PROVIDER_LABELS: Record<CloudStorageProvider, string> = { aws_s3: 'AWS S3', cloudinary: 'Cloudinary' }

export const SavedCloudImagesPanel: React.FC = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { isAuthenticated, providers } = useCloudStorageProviders()
  const [targetProvider, setTargetProvider] = useState<CloudStorageProvider>('aws_s3')
  const [filterProvider, setFilterProvider] = useState<'all' | CloudStorageProvider>('all')
  const [images, setImages] = useState<SavedCloudImageItem[]>([])
  const [loading, setLoading] = useState(false)
  const [downloadingId, setDownloadingId] = useState<number | null>(null)
  const [selectMode, setSelectMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [uploadState, setUploadState] = useState<ImageProcessState>(IDLE_PROCESS_STATE)
  const uploadingRef = useRef(false)
  const activeProvider = providers.includes(targetProvider) ? targetProvider : providers[0]

  const loadImages = useCallback(async () => {
    if (!isAuthenticated) return
    setLoading(true)
    try {
      const list = await cloudStorageApi.listImages(filterProvider === 'all' ? undefined : filterProvider)
      setImages(list)
    } catch { /* ignore */ } finally { setLoading(false) }
  }, [filterProvider, isAuthenticated])

  useEffect(() => {
    if (!isAuthenticated) return
    let active = true
    void cloudStorageApi
      .listImages(filterProvider === 'all' ? undefined : filterProvider)
      .then((list) => { if (active) setImages(list) })
      .catch(() => { /* ignore */ })
    return () => { active = false }
  }, [filterProvider, isAuthenticated])

  const handleDirectUpload = async (files: File[]) => {
    if (!activeProvider || files.length === 0 || uploadingRef.current) return
    uploadingRef.current = true
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        setUploadState({ active: true, percent: 10, stage: `${i + 1}/${files.length}: ${file.name}` })
        const objUrl = URL.createObjectURL(file)
        try {
          const img = await loadImageElement(objUrl).catch(() => null)
          await cloudStorageApi.uploadDirectToCloud(
            file, file.name, activeProvider,
            img ? { width: img.naturalWidth, height: img.naturalHeight } : undefined,
            (percent) => setUploadState({ active: true, percent, stage: `${i + 1}/${files.length}: ${file.name}` }),
          )
          message.success(t('imageStudio.uploadCloudSuccess', { provider: PROVIDER_LABELS[activeProvider] }))
        } catch (err) {
          const msg = isAxiosError<{ message?: string }>(err) ? err.response?.data?.message : undefined
          message.error(msg || t('imageStudio.uploadCloudError'))
        } finally { URL.revokeObjectURL(objUrl) }
      }
      setUploadState(IDLE_PROCESS_STATE)
      await loadImages()
    } finally { uploadingRef.current = false }
  }

  const handleDelete = async (id: number) => {
    try {
      await cloudStorageApi.deleteImage(id)
      setImages((prev) => prev.filter((item) => item.id !== id))
      setSelectedIds((prev) => prev.filter((itemId) => itemId !== id))
      message.success(t('imageStudio.deleteCloudSuccess'))
    } catch { message.error(t('imageStudio.deleteCloudError')) }
  }

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return
    setBulkDeleting(true)
    try {
      const deleted = await cloudStorageApi.bulkDeleteImages(selectedIds)
      const removedSet = new Set(selectedIds)
      setImages((prev) => prev.filter((item) => !removedSet.has(item.id)))
      setSelectedIds([])
      setSelectMode(false)
      message.success(t('imageStudio.bulkDeleteSuccess', { count: deleted }))
    } catch { message.error(t('imageStudio.deleteCloudError')) } finally { setBulkDeleting(false) }
  }

  const handleDownload = async (item: SavedCloudImageItem) => {
    setDownloadingId(item.id)
    try {
      const res = await fetch(item.url)
      if (!res.ok) throw new Error('Download failed')
      const blob = await res.blob()
      downloadBlob(blob, item.filename, blob.type || item.mime_type)
    } catch { window.open(item.url, '_blank', 'noopener,noreferrer') } finally { setDownloadingId(null) }
  }

  const toggleSelectMode = () => {
    setSelectMode((prev) => !prev)
    setSelectedIds([])
  }

  const allSelected = images.length > 0 && selectedIds.length === images.length

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="large" className="mt-4">
      <Card
        title={<Text strong>{t('imageStudio.directUploadTitle')}</Text>}
        extra={providers.length > 0 && (
          <Space>
            <Text type="secondary" className="text-xs">{t('imageStudio.targetCloudLabel')}:</Text>
            <Select size="small" value={activeProvider} onChange={setTargetProvider} style={{ width: 140 }} options={providers.map((p) => ({ value: p, label: PROVIDER_LABELS[p] }))} />
          </Space>
        )}
      >
        {providers.length === 0 ? (
          <Alert type="info" showIcon message={t('imageStudio.noCloudConnectedTitle')} description={t('imageStudio.noCloudConnectedDesc')} action={<Button type="primary" size="small" icon={<LinkOutlined />} onClick={() => void navigate('/cloud-storage')}>{t('imageStudio.connectCloudBtn')}</Button>} />
        ) : (
          <><ImageProcessBar state={uploadState} /><ImageDropzone multiple onFilesSelected={(files) => void handleDirectUpload(files)} hint={t('imageStudio.directUploadHint')} /></>
        )}
      </Card>

      <Card
        title={<Text strong>{t('imageStudio.savedGalleryTitle')} ({images.length})</Text>}
        extra={
          <Space wrap>
            {images.length > 0 && (
              <Button size="small" type={selectMode ? 'primary' : 'default'} icon={<CheckSquareOutlined />} onClick={toggleSelectMode}>
                {selectMode ? t('imageStudio.cancelSelectBtn') : t('imageStudio.selectMultipleBtn')}
              </Button>
            )}
            <Select size="small" value={filterProvider} onChange={setFilterProvider} style={{ width: 130 }} options={[{ value: 'all', label: t('imageStudio.filterAll') }, { value: 'aws_s3', label: 'AWS S3' }, { value: 'cloudinary', label: 'Cloudinary' }]} />
            <Button size="small" icon={<ReloadOutlined spin={loading} />} onClick={() => void loadImages()}>{t('imageStudio.refreshBtn')}</Button>
          </Space>
        }
      >
        {selectMode && images.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-500/30 bg-blue-500/5 px-3 py-2">
            <Space>
              <Button size="small" onClick={() => setSelectedIds(allSelected ? [] : images.map((img) => img.id))}>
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
                  onToggleSelect={(id) => setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))}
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
