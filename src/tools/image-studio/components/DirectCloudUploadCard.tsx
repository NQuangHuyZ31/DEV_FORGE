import React, { useRef, useState } from 'react'
import { Alert, Button, Card, Select, Space, Typography, message } from 'antd'
import { LinkOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import type { CloudStorageProvider } from '@/core/types/integration'
import { IDLE_PROCESS_STATE } from '../configs/imagePresets'
import { cloudStorageApi } from '../services/cloudStorageApi'
import { loadImageElement } from '../utils/canvasProcessor'
import { ImageDropzone } from './ImageDropzone'
import { ImageProcessBar, type ImageProcessState } from './ImageProcessBar'

const { Text } = Typography
const PROVIDER_LABELS: Record<CloudStorageProvider, string> = { aws_s3: 'AWS S3', cloudinary: 'Cloudinary' }

export interface DirectCloudUploadCardProps {
  providers: CloudStorageProvider[]
  onUploaded: () => Promise<void>
}

export const DirectCloudUploadCard: React.FC<DirectCloudUploadCardProps> = ({ providers, onUploaded }) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [targetProvider, setTargetProvider] = useState<CloudStorageProvider>('aws_s3')
  const [uploadState, setUploadState] = useState<ImageProcessState>(IDLE_PROCESS_STATE)
  const uploadingRef = useRef(false)
  const activeProvider = providers.includes(targetProvider) ? targetProvider : providers[0]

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
          message.error(extractApiErrorMessage(err, t('imageStudio.uploadCloudError')))
        } finally {
          URL.revokeObjectURL(objUrl)
        }
      }
      setUploadState(IDLE_PROCESS_STATE)
      await onUploaded()
    } finally {
      uploadingRef.current = false
    }
  }

  return (
    <Card
      title={<Text strong>{t('imageStudio.directUploadTitle')}</Text>}
      extra={providers.length > 0 && (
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
      )}
    >
      {providers.length === 0 ? (
        <Alert
          type="info"
          showIcon
          title={t('imageStudio.noCloudConnectedTitle')}
          description={t('imageStudio.noCloudConnectedDesc')}
          action={
            <Button type="primary" size="small" icon={<LinkOutlined />} onClick={() => void navigate('/cloud-storage')}>
              {t('imageStudio.connectCloudBtn')}
            </Button>
          }
        />
      ) : (
        <>
          <ImageProcessBar state={uploadState} />
          <ImageDropzone
            multiple
            onFilesSelected={(files) => void handleDirectUpload(files)}
            hint={t('imageStudio.directUploadHint')}
          />
        </>
      )}
    </Card>
  )
}
