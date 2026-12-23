import React from 'react'
import { Button, Space, Tag, Typography } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { downloadBlob } from '@/core/utils/file'
import { formatVideoSize } from '../utils/videoFormat'

const { Text } = Typography

export interface GifResultCardProps {
  blob: Blob
  url: string
  filename: string
}

export const GifResultCard: React.FC<GifResultCardProps> = ({ blob, url, filename }) => {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-2">
      <img src={url} alt={t('videoStudio.generatedGifAlt')} className="w-full rounded border border-black/15 dark:border-white/15" />
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Space size={4}>
          <Tag color="green" className="!m-0">GIF</Tag>
          <Text strong className="text-xs">{formatVideoSize(blob.size)}</Text>
        </Space>
        <Button size="small" type="primary" icon={<DownloadOutlined />} onClick={() => downloadBlob(blob, filename, 'image/gif')}>
          {t('common.download')}
        </Button>
      </div>
    </div>
  )
}
