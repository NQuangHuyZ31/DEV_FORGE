import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Button, Card, Col, Empty, Popconfirm, Row, Select, Space, Spin, Tag, Typography, message } from 'antd'
import { CopyOutlined, DeleteOutlined, DownloadOutlined, ExportOutlined, LinkOutlined, ReloadOutlined } from '@ant-design/icons'
import { isAxiosError } from 'axios'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { downloadBlob } from '@/core/utils/file'
import type { CloudStorageProvider } from '@/tools/integrations/types/integration'
import { IDLE_PROCESS_STATE } from '../configs/imagePresets'
import { useCloudStorageProviders } from '../hooks/useCloudStorageProviders'
import { cloudStorageApi, type SavedCloudImageItem } from '../services/cloudStorageApi'
import { formatBytes, loadImageElement } from '../utils/canvasProcessor'
import { ImageDropzone } from './ImageDropzone'
import { ImageProcessBar, type ImageProcessState } from './ImageProcessBar'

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
            file,
            file.name,
            activeProvider,
            img ? { width: img.naturalWidth, height: img.naturalHeight } : undefined,
            (percent) => setUploadState({ active: true, percent, stage: `${i + 1}/${files.length}: ${file.name}` }),
          )
          message.success(t('imageStudio.uploadCloudSuccess', { provider: PROVIDER_LABELS[activeProvider] }))
        } catch (err) {
          const msg = isAxiosError<{ message?: string }>(err) ? err.response?.data?.message : undefined
          message.error(msg || t('imageStudio.uploadCloudError'))
        } finally {
          URL.revokeObjectURL(objUrl)
        }
      }
      setUploadState(IDLE_PROCESS_STATE)
      await loadImages()
    } finally {
      uploadingRef.current = false
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await cloudStorageApi.deleteImage(id)
      setImages((prev) => prev.filter((item) => item.id !== id))
      message.success(t('imageStudio.deleteCloudSuccess'))
    } catch {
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

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="large" className="mt-4">
      <Card
        title={<Text strong>{t('imageStudio.directUploadTitle')}</Text>}
        extra={
          providers.length > 0 && (
            <Space>
              <Text type="secondary" className="text-xs">{t('imageStudio.targetCloudLabel')}:</Text>
              <Select
                size="small"
                value={activeProvider}
                onChange={setTargetProvider}
                style={{ width: 140 }}
                options={providers.map((p) => ({ value: p, label: PROVIDER_LABELS[p] }))}
              />
            </Space>
          )
        }
      >
        {providers.length === 0 ? (
          <Alert
            type="info"
            showIcon
            message={t('imageStudio.noCloudConnectedTitle')}
            description={t('imageStudio.noCloudConnectedDesc')}
            action={<Button type="primary" size="small" icon={<LinkOutlined />} onClick={() => void navigate('/cloud-storage')}>{t('imageStudio.connectCloudBtn')}</Button>}
          />
        ) : (
          <>
            <ImageProcessBar state={uploadState} />
            <ImageDropzone multiple onFilesSelected={(files) => void handleDirectUpload(files)} hint={t('imageStudio.directUploadHint')} />
          </>
        )}
      </Card>

      <Card
        title={<Text strong>{t('imageStudio.savedGalleryTitle')} ({images.length})</Text>}
        extra={
          <Space>
            <Select
              size="small"
              value={filterProvider}
              onChange={setFilterProvider}
              style={{ width: 130 }}
              options={[{ value: 'all', label: t('imageStudio.filterAll') }, { value: 'aws_s3', label: 'AWS S3' }, { value: 'cloudinary', label: 'Cloudinary' }]}
            />
            <Button size="small" icon={<ReloadOutlined spin={loading} />} onClick={() => void loadImages()}>{t('imageStudio.refreshBtn')}</Button>
          </Space>
        }
      >
        <Spin spinning={loading}>
          {images.length === 0 ? (
            <Empty description={t('imageStudio.noSavedImages')} />
          ) : (
            <Row gutter={[16, 16]}>
              {images.map((item) => (
                <Col key={item.id} xs={24} sm={12} md={8} xl={6} className="flex">
                  <Card
                    size="small"
                    className="w-full h-full flex flex-col"
                    styles={{ body: { flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' } }}
                    cover={
                      <div className="h-40 w-full overflow-hidden bg-slate-900/20">
                        <img src={item.url} alt={item.filename} className="h-full w-full object-cover block" loading="lazy" />
                      </div>
                    }
                    actions={[
                      <Button key="copy" type="text" size="small" icon={<CopyOutlined />} onClick={() => { void navigator.clipboard.writeText(item.url); message.success(t('imageStudio.urlCopied')) }}>{t('imageStudio.copyUrl')}</Button>,
                      <Button key="download" type="text" size="small" icon={<DownloadOutlined />} loading={downloadingId === item.id} onClick={() => void handleDownload(item)} />,
                      <Button key="open" type="text" size="small" icon={<ExportOutlined />} onClick={() => window.open(item.url, '_blank', 'noopener,noreferrer')} />,
                      <Popconfirm key="del" title={t('imageStudio.confirmDeleteCloud')} onConfirm={() => void handleDelete(item.id)}>
                        <Button type="text" danger size="small" icon={<DeleteOutlined />} />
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
              ))}
            </Row>
          )}
        </Spin>
      </Card>
    </Space>
  )
}
