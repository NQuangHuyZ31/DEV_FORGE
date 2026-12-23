import React from 'react'
import { Button, Card, Space, Tag, Typography } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { downloadBlob } from '@/core/utils/file'
import type { VideoExportResult } from '../types/video'
import { formatVideoSize, stripExtension } from '../utils/videoFormat'

const { Text } = Typography

export interface VideoExportResultCardProps {
  result: VideoExportResult
  sourceName: string
  suffix?: string
}

export const VideoExportResultCard: React.FC<VideoExportResultCardProps> = ({
  result,
  sourceName,
  suffix = 'trimmed',
}) => {
  const { t } = useTranslation()

  return (
    <Card size="small">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Space size="small" wrap>
          <Tag color="green" className="!m-0">{result.extension.toUpperCase()}</Tag>
          <Text className="text-xs">{result.width}×{result.height}</Text>
          <Text strong className="text-xs">{formatVideoSize(result.size)}</Text>
        </Space>
        <Button
          size="small"
          type="primary"
          icon={<DownloadOutlined />}
          onClick={() => downloadBlob(result.blob, `${stripExtension(sourceName)}-${suffix}.${result.extension}`, result.mimeType)}
        >
          {t('common.download')}
        </Button>
      </div>
      <video src={result.url} controls playsInline className="w-full max-h-[260px] rounded bg-black mt-2" />
    </Card>
  )
}
