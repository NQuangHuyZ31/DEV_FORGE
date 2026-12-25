import React, { useState } from 'react'
import { Button, Dropdown, message } from 'antd'
import { CloudUploadOutlined, DownOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { copyToClipboard } from '@/core/utils/clipboard'
import type { CloudStorageProvider } from '@/core/types/integration'
import { cloudStorageApi } from '../services/cloudStorageApi'

export interface CloudUploadPayload {
  blob: Blob
  filename: string
  width?: number
  height?: number
}

interface UploadToCloudButtonProps {
  providers: CloudStorageProvider[]
  disabled?: boolean
  size?: 'small' | 'middle'
  onGetPayload: () => Promise<CloudUploadPayload | null>
  onUploaded?: (url: string) => void
}

const PROVIDER_LABELS: Record<CloudStorageProvider, string> = {
  aws_s3: 'AWS S3',
  cloudinary: 'Cloudinary',
}

export const UploadToCloudButton: React.FC<UploadToCloudButtonProps> = ({
  providers,
  disabled,
  size = 'small',
  onGetPayload,
  onUploaded,
}) => {
  const { t } = useTranslation()
  const [uploading, setUploading] = useState(false)

  if (providers.length === 0) return null

  const handleUpload = async (provider: CloudStorageProvider) => {
    if (uploading) return
    setUploading(true)
    try {
      const payload = await onGetPayload()
      if (!payload) return
      const saved = await cloudStorageApi.uploadDirectToCloud(
        payload.blob,
        payload.filename,
        provider,
        { width: payload.width, height: payload.height },
      )
      await copyToClipboard(saved.url)
      message.success(t('imageStudio.uploadCloudSuccess', { provider: PROVIDER_LABELS[provider] }))
      onUploaded?.(saved.url)
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('imageStudio.uploadCloudError')))
    } finally {
      setUploading(false)
    }
  }

  if (providers.length === 1) {
    const onlyProvider = providers[0]
    return (
      <Button
        size={size}
        icon={<CloudUploadOutlined />}
        loading={uploading}
        disabled={disabled}
        onClick={() => void handleUpload(onlyProvider)}
      >
        {t('imageStudio.uploadCloudBtn')} ({PROVIDER_LABELS[onlyProvider]})
      </Button>
    )
  }

  return (
    <Dropdown
      disabled={disabled || uploading}
      menu={{
        items: providers.map((provider) => ({
          key: provider,
          label: PROVIDER_LABELS[provider],
          onClick: () => void handleUpload(provider),
        })),
      }}
    >
      <Button size={size} icon={<CloudUploadOutlined />} loading={uploading} disabled={disabled}>
        {t('imageStudio.uploadCloudBtn')} <DownOutlined />
      </Button>
    </Dropdown>
  )
}
