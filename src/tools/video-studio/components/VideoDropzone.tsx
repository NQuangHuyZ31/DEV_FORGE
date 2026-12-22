import React from 'react'
import { Button, Card, Space, Tag, Typography, Upload, message } from 'antd'
import { ClearOutlined, InboxOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { MAX_VIDEO_FILE_BYTES } from '../configs/videoPresets'
import type { VideoMetadata } from '../types/video'
import { formatDuration, formatVideoSize, isValidVideoFile } from '../utils/videoFormat'

const { Text } = Typography

export interface VideoDropzoneProps {
  meta: VideoMetadata | null
  onSelectFile: (file: File) => void
  onClear: () => void
}

export const VideoDropzone: React.FC<VideoDropzoneProps> = ({ meta, onSelectFile, onClear }) => {
  const { t } = useTranslation()

  const handleBeforeUpload = (file: File) => {
    if (!isValidVideoFile(file)) {
      message.warning(t('videoStudio.invalidFileType'))
      return false
    }
    if (file.size > MAX_VIDEO_FILE_BYTES) {
      message.warning(t('videoStudio.fileTooLarge'))
      return false
    }
    onSelectFile(file)
    return false
  }

  if (!meta) {
    return (
      <Upload.Dragger
        accept="video/*"
        showUploadList={false}
        beforeUpload={handleBeforeUpload}
      >
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">{t('videoStudio.dropTitle')}</p>
        <p className="ant-upload-hint">{t('videoStudio.dropHint')}</p>
      </Upload.Dragger>
    )
  }

  return (
    <Card size="small">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Space wrap size="small">
          <Text strong className="break-all">{meta.name}</Text>
          <Tag className="!m-0">{formatVideoSize(meta.size)}</Tag>
          {meta.width > 0 && meta.height > 0 && (
            <Tag color="blue" className="!m-0">{meta.width}×{meta.height}</Tag>
          )}
          {meta.duration > 0 && (
            <Tag color="green" className="!m-0">{formatDuration(meta.duration)}</Tag>
          )}
        </Space>
        <Space size="small">
          <Upload
            accept="video/*"
            showUploadList={false}
            beforeUpload={handleBeforeUpload}
          >
            <Button size="small">{t('videoStudio.changeVideo')}</Button>
          </Upload>
          <Button size="small" danger icon={<ClearOutlined />} onClick={onClear}>
            {t('common.clear')}
          </Button>
        </Space>
      </div>
    </Card>
  )
}
