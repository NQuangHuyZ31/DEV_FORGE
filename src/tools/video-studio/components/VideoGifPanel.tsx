import React, { useEffect, useRef, useState } from 'react'
import { Button, Card, Col, Progress, Row, Select, Slider, Space, Tag, Typography, message } from 'antd'
import { DownloadOutlined, FileGifOutlined, StopOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { downloadBlob } from '@/core/utils/file'
import type { VideoMetadata } from '../types/video'
import { exportVideoToGif } from '../utils/gifExporter'
import { formatDuration, formatVideoSize, stripExtension } from '../utils/videoFormat'

const { Text } = Typography

export interface VideoGifPanelProps {
  srcUrl: string
  meta: VideoMetadata
  onLoadedMetadata: (video: HTMLVideoElement) => void
}

const FPS_OPTIONS = [5, 8, 10, 12, 15].map((v) => ({ value: v, label: `${v} FPS` }))
const WIDTH_OPTIONS = [320, 480, 640, 800].map((v) => ({ value: v, label: `${v}px` }))

export const VideoGifPanel: React.FC<VideoGifPanelProps> = ({ srcUrl, meta, onLoadedMetadata }) => {
  const { t } = useTranslation()
  const videoRef = useRef<HTMLVideoElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const maxDuration = Math.max(0.5, Number((meta.duration || 10).toFixed(1)))
  const [range, setRange] = useState<[number, number]>([0, Math.min(5, maxDuration)])
  const [fps, setFps] = useState(10)
  const [width, setWidth] = useState(480)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [gifResult, setGifResult] = useState<{ blob: Blob; url: string } | null>(null)

  useEffect(() => {
    return () => { if (gifResult) URL.revokeObjectURL(gifResult.url) }
  }, [gifResult])

  const effectiveRange: [number, number] = [Math.min(range[0], maxDuration), Math.min(range[1], maxDuration)]

  const handleRangeChange = (val: number | number[]) => {
    const next = val as [number, number]
    const el = videoRef.current
    if (el) el.currentTime = next[0] !== effectiveRange[0] ? next[0] : next[1]
    setRange(next)
  }

  const handleCreateGif = async () => {
    const ctrl = new AbortController()
    abortRef.current = ctrl
    setBusy(true); setProgress(0)
    try {
      const blob = await exportVideoToGif(srcUrl, {
        startTime: effectiveRange[0], endTime: effectiveRange[1], fps, width,
        onProgress: setProgress, signal: ctrl.signal,
      })
      const url = URL.createObjectURL(blob)
      setGifResult((prev) => { if (prev) URL.revokeObjectURL(prev.url); return { blob, url } })
      message.success(t('videoStudio.gifSuccess'))
    } catch (err) {
      message.error(err instanceof Error ? err.message : t('videoStudio.gifError'))
    } finally { setBusy(false); abortRef.current = null }
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={13}>
        <Card size="small" title={t('videoStudio.previewTitle')}>
          <video
            ref={videoRef} src={srcUrl} controls playsInline muted
            className="w-full max-h-[400px] rounded bg-black"
            onLoadedMetadata={(e) => {
              onLoadedMetadata(e.currentTarget)
              if (e.currentTarget.duration > 0) setRange([0, Math.min(5, Number(e.currentTarget.duration.toFixed(1)))])
            }}
          />
        </Card>
      </Col>

      <Col xs={24} lg={11}>
        <Card size="small" title={t('videoStudio.gifSettings')}>
          <Space orientation="vertical" size="middle" className="w-full">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <Text>{t('videoStudio.trimRange')}</Text>
                <Text strong>{formatDuration(effectiveRange[0])} → {formatDuration(effectiveRange[1])}</Text>
              </div>
              <Slider range min={0} max={maxDuration} step={0.1} value={effectiveRange} onChange={handleRangeChange} />
            </div>

            <Row gutter={[12, 12]}>
              <Col span={12}><Text className="text-xs block mb-1">FPS</Text><Select value={fps} onChange={setFps} style={{ width: '100%' }} options={FPS_OPTIONS} /></Col>
              <Col span={12}><Text className="text-xs block mb-1">{t('videoStudio.gifWidth')}</Text><Select value={width} onChange={setWidth} style={{ width: '100%' }} options={WIDTH_OPTIONS} /></Col>
            </Row>

            {busy && <Progress percent={progress} status="active" />}

            <Space wrap>
              <Button type="primary" icon={<FileGifOutlined />} loading={busy} onClick={() => void handleCreateGif()}>
                {t('videoStudio.createGifBtn')}
              </Button>
              {busy && <Button danger icon={<StopOutlined />} onClick={() => abortRef.current?.abort()}>{t('common.cancel')}</Button>}
            </Space>

            {gifResult && (
              <div className="flex flex-col gap-2">
                <img src={gifResult.url} alt={t('videoStudio.generatedGifAlt')} className="w-full rounded border border-black/15 dark:border-white/15" />
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <Space size={4}>
                    <Tag color="green" className="!m-0">GIF</Tag>
                    <Text strong className="text-xs">{formatVideoSize(gifResult.blob.size)}</Text>
                  </Space>
                  <Button size="small" type="primary" icon={<DownloadOutlined />} onClick={() => downloadBlob(gifResult.blob, `${stripExtension(meta.name)}.gif`, 'image/gif')}>
                    {t('common.download')}
                  </Button>
                </div>
              </div>
            )}
          </Space>
        </Card>
      </Col>
    </Row>
  )
}
