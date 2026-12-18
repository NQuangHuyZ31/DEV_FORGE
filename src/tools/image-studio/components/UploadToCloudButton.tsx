import React, { useState } from 'react'
import { Button, Dropdown, message } from 'antd'
import { CloudUploadOutlined, DownOutlined } from '@ant-design/icons'
import { isAxiosError } from 'axios'
import { useTranslation } from 'react-i18next'
import type { CloudStorageProvider } from '@/tools/integrations/types/integration'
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
      await navigator.clipboard?.writeText(saved.url).catch(() => {})
      message.success(t('imageStudio.uploadCloudSuccess', { provider: PROVIDER_LABELS[provider] }))
      onUploaded?.(saved.url)
    } catch (err) {
      const msg = isAxiosError<{ message?: string }>(err) ? err.response?.data?.message : undefined
      message.error(msg || t('imageStudio.uploadCloudError'))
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
