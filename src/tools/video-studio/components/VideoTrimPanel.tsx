import React, { useEffect, useRef, useState } from 'react'
import { Button, Card, Col, Progress, Row, Select, Slider, Space, Switch, Tag, Typography, message } from 'antd'
import { DownloadOutlined, ScissorOutlined, StopOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { downloadBlob } from '@/core/utils/file'
import { BITRATE_OPTIONS, RESOLUTION_OPTIONS, SPEED_OPTIONS } from '../configs/videoPresets'
import type { VideoExportResult, VideoMetadata } from '../types/video'
import { exportProcessedVideo } from '../utils/videoExporter'
import { formatDuration, formatVideoSize, stripExtension } from '../utils/videoFormat'

const { Text } = Typography

export interface VideoTrimPanelProps {
  srcUrl: string
  meta: VideoMetadata
  onLoadedMetadata: (video: HTMLVideoElement) => void
}

export const VideoTrimPanel: React.FC<VideoTrimPanelProps> = ({ srcUrl, meta, onLoadedMetadata }) => {
  const { t } = useTranslation()
  const videoRef = useRef<HTMLVideoElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const [range, setRange] = useState<[number, number]>([0, meta.duration || 10])
  const [resolution, setResolution] = useState('original')
  const [bitrate, setBitrate] = useState(4_000_000)
  const [speed, setSpeed] = useState(1)
  const [mute, setMute] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<VideoExportResult | null>(null)

  useEffect(() => {
    return () => { if (result) URL.revokeObjectURL(result.url) }
  }, [result])

  const maxDuration = Math.max(0.5, Number((meta.duration || 10).toFixed(1)))
  const effectiveRange: [number, number] = [Math.min(range[0], maxDuration), range[1] > maxDuration ? maxDuration : range[1]]

  const handleVideoLoaded = (el: HTMLVideoElement) => {
    onLoadedMetadata(el)
    if (Number.isFinite(el.duration) && el.duration > 0) setRange([0, Number(el.duration.toFixed(1))])
    setResult((prev) => { if (prev) URL.revokeObjectURL(prev.url); return null })
  }

  const handleExport = async () => {
    const controller = new AbortController()
    abortRef.current = controller
    setExporting(true); setProgress(0)
    try {
      const maxHeight = RESOLUTION_OPTIONS.find((r) => r.value === resolution)?.maxHeight ?? null
      const res = await exportProcessedVideo(srcUrl, {
        startTime: effectiveRange[0], endTime: effectiveRange[1], maxHeight, videoBitsPerSecond: bitrate,
        playbackRate: speed, mute, onProgress: setProgress, signal: controller.signal,
      })
      setResult((prev) => { if (prev) URL.revokeObjectURL(prev.url); return res })
      message.success(t('videoStudio.exportSuccess'))
    } catch (err) {
      message.error(err instanceof Error ? err.message : t('videoStudio.exportError'))
    } finally { setExporting(false); abortRef.current = null }
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={14}>
        <Card size="small" title={t('videoStudio.previewTitle')}>
          <video ref={videoRef} src={srcUrl} controls playsInline className="w-full max-h-[420px] rounded bg-black" onLoadedMetadata={(e) => handleVideoLoaded(e.currentTarget)} />
        </Card>
      </Col>

      <Col xs={24} lg={10}>
        <Card size="small" title={t('videoStudio.trimSettings')}>
          <Space orientation="vertical" size="middle" className="w-full">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <Text>{t('videoStudio.trimRange')}</Text>
                <Text strong>{formatDuration(effectiveRange[0])} → {formatDuration(effectiveRange[1])}</Text>
              </div>
              <Slider
                range
                min={0}
                max={maxDuration}
                step={0.1}
                value={effectiveRange}
                onChange={(val) => setRange(val as [number, number])}
              />
            </div>

            <Row gutter={[12, 12]}>
              <Col span={12}>
                <Text className="text-xs block mb-1">{t('videoStudio.resolution')}</Text>
                <Select value={resolution} onChange={setResolution} style={{ width: '100%' }} options={RESOLUTION_OPTIONS} />
              </Col>
              <Col span={12}>
                <Text className="text-xs block mb-1">{t('videoStudio.quality')}</Text>
                <Select value={bitrate} onChange={setBitrate} style={{ width: '100%' }} options={BITRATE_OPTIONS} />
              </Col>
              <Col span={12}>
                <Text className="text-xs block mb-1">{t('videoStudio.speed')}</Text>
                <Select value={speed} onChange={setSpeed} style={{ width: '100%' }} options={SPEED_OPTIONS} />
              </Col>
              <Col span={12} className="flex items-end pb-1">
                <Space size="small">
                  <Switch checked={mute} onChange={setMute} />
                  <Text className="text-xs">{t('videoStudio.muteAudio')}</Text>
                </Space>
              </Col>
            </Row>

            {exporting && <Progress percent={progress} status="active" />}

            <Space wrap>
              <Button type="primary" icon={<ScissorOutlined />} loading={exporting} onClick={() => void handleExport()}>
                {t('videoStudio.exportVideo')}
              </Button>
              {exporting && (
                <Button danger icon={<StopOutlined />} onClick={() => abortRef.current?.abort()}>
                  {t('common.cancel')}
                </Button>
              )}
            </Space>

            {result && (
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
                    onClick={() => downloadBlob(result.blob, `${stripExtension(meta.name)}-trimmed.${result.extension}`, result.mimeType)}
                  >
                    {t('common.download')}
                  </Button>
                </div>
              </Card>
            )}
          </Space>
        </Card>
      </Col>
    </Row>
  )
}
