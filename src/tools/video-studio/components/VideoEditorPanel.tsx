import React, { useEffect, useState } from 'react'
import { Button, Card, Col, Progress, Row, Select, Slider, Space, Tag, Typography, message } from 'antd'
import { DownloadOutlined, ReloadOutlined, RotateRightOutlined, SwapOutlined, VideoCameraOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { downloadBlob } from '@/core/utils/file'
import { ASPECT_OPTIONS, DEFAULT_VIDEO_FILTERS } from '../configs/videoPresets'
import type { VideoAspectPreset, VideoExportResult, VideoFilterState, VideoMetadata } from '../types/video'
import { exportProcessedVideo } from '../utils/videoExporter'
import { buildCssFilterString, formatVideoSize, stripExtension } from '../utils/videoFormat'

const { Text } = Typography

export interface VideoEditorPanelProps {
  srcUrl: string
  meta: VideoMetadata
  onLoadedMetadata: (video: HTMLVideoElement) => void
}

export const VideoEditorPanel: React.FC<VideoEditorPanelProps> = ({ srcUrl, meta, onLoadedMetadata }) => {
  const { t } = useTranslation()
  const [filters, setFilters] = useState<VideoFilterState>(DEFAULT_VIDEO_FILTERS)
  const [exporting, setExporting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<VideoExportResult | null>(null)

  useEffect(() => {
    return () => { if (result) URL.revokeObjectURL(result.url) }
  }, [result])

  const update = <K extends keyof VideoFilterState>(key: K, value: VideoFilterState[K]) =>
    setFilters((prev) => ({ ...prev, [key]: value }))

  const previewTransform = `rotate(${filters.rotate}deg) scaleX(${filters.flipH ? -1 : 1}) scaleY(${filters.flipV ? -1 : 1})`

  const handleExport = async () => {
    setExporting(true)
    setProgress(0)
    try {
      const res = await exportProcessedVideo(srcUrl, {
        startTime: 0,
        endTime: meta.duration || 10,
        maxHeight: null,
        videoBitsPerSecond: 4_000_000,
        playbackRate: 1,
        mute: false,
        filters,
        onProgress: setProgress,
      })
      setResult((prev) => { if (prev) URL.revokeObjectURL(prev.url); return res })
      message.success(t('videoStudio.exportSuccess'))
    } catch (err) {
      message.error(err instanceof Error ? err.message : t('videoStudio.exportError'))
    } finally {
      setExporting(false)
    }
  }

  const sliderItems: Array<{ key: 'brightness' | 'contrast' | 'saturation' | 'grayscale' | 'blur'; label: string; min: number; max: number }> = [
    { key: 'brightness', label: t('videoStudio.brightness'), min: 20, max: 200 },
    { key: 'contrast', label: t('videoStudio.contrast'), min: 20, max: 200 },
    { key: 'saturation', label: t('videoStudio.saturation'), min: 0, max: 200 },
    { key: 'grayscale', label: t('videoStudio.grayscale'), min: 0, max: 100 },
    { key: 'blur', label: t('videoStudio.blur'), min: 0, max: 12 },
  ]

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={13}>
        <Card size="small" title={t('videoStudio.previewTitle')}>
          <div className="overflow-hidden rounded bg-black flex justify-center">
            <video
              src={srcUrl}
              controls
              playsInline
              onLoadedMetadata={(e) => onLoadedMetadata(e.currentTarget)}
              className="max-h-[420px] max-w-full"
              style={{ filter: buildCssFilterString(filters), transform: previewTransform }}
            />
          </div>
        </Card>
      </Col>

      <Col xs={24} lg={11}>
        <Card
          size="small"
          title={t('videoStudio.filtersTitle')}
          extra={<Button size="small" icon={<ReloadOutlined />} onClick={() => setFilters(DEFAULT_VIDEO_FILTERS)}>{t('videoStudio.resetFilters')}</Button>}
        >
          <Space orientation="vertical" size="small" className="w-full">
            <div>
              <Text className="text-xs block mb-1">{t('videoStudio.aspectRatio')}</Text>
              <Select
                value={filters.aspect}
                onChange={(v) => update('aspect', v as VideoAspectPreset)}
                style={{ width: '100%' }}
                options={ASPECT_OPTIONS}
              />
            </div>

            {sliderItems.map((item) => (
              <div key={item.key}>
                <div className="flex justify-between text-xs">
                  <Text>{item.label}</Text>
                  <Text type="secondary">{filters[item.key]}</Text>
                </div>
                <Slider min={item.min} max={item.max} value={filters[item.key]} onChange={(v) => update(item.key, v)} />
              </div>
            ))}

            <Space wrap>
              <Button size="small" icon={<RotateRightOutlined />} onClick={() => update('rotate', ((filters.rotate + 90) % 360) as 0 | 90 | 180 | 270)}>
                {t('videoStudio.rotate90')} ({filters.rotate}°)
              </Button>
              <Button size="small" type={filters.flipH ? 'primary' : 'default'} icon={<SwapOutlined />} onClick={() => update('flipH', !filters.flipH)}>
                {t('videoStudio.flipH')}
              </Button>
              <Button size="small" type={filters.flipV ? 'primary' : 'default'} icon={<SwapOutlined rotate={90} />} onClick={() => update('flipV', !filters.flipV)}>
                {t('videoStudio.flipV')}
              </Button>
            </Space>

            {exporting && <Progress percent={progress} status="active" />}

            <Button type="primary" icon={<VideoCameraOutlined />} loading={exporting} onClick={() => void handleExport()}>
              {t('videoStudio.exportFiltered')}
            </Button>

            {result && (
              <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                <Space size="small">
                  <Tag color="green" className="!m-0">{result.extension.toUpperCase()}</Tag>
                  <Text strong className="text-xs">{result.width}×{result.height} · {formatVideoSize(result.size)}</Text>
                </Space>
                <Button size="small" type="primary" icon={<DownloadOutlined />} onClick={() => downloadBlob(result.blob, `${stripExtension(meta.name)}-edited.${result.extension}`, result.mimeType)}>
                  {t('common.download')}
                </Button>
              </div>
            )}
          </Space>
        </Card>
      </Col>
    </Row>
  )
}
