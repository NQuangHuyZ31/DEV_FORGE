import React, { useEffect, useRef, useState } from 'react'
import { Button, Card, Col, Progress, Row, Select, Space, Typography, message } from 'antd'
import { AppstoreOutlined, CameraOutlined, DownloadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { downloadBlob } from '@/core/utils/file'
import { CONTACT_SHEET_GRIDS, FRAME_FORMAT_OPTIONS } from '../configs/videoPresets'
import type { VideoFrameFormat, VideoMetadata } from '../types/video'
import { captureCurrentFrameBlob, generateContactSheetBlob } from '../utils/frameCapture'
import { formatDuration, stripExtension } from '../utils/videoFormat'

const { Text } = Typography

export interface VideoFramesPanelProps {
  srcUrl: string
  meta: VideoMetadata
  onLoadedMetadata: (video: HTMLVideoElement) => void
}

export const VideoFramesPanel: React.FC<VideoFramesPanelProps> = ({ srcUrl, meta, onLoadedMetadata }) => {
  const { t } = useTranslation()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [format, setFormat] = useState<VideoFrameFormat>('image/png')
  const [gridKey, setGridKey] = useState('3x3')
  const [sheetBusy, setSheetBusy] = useState(false)
  const [sheetProgress, setSheetProgress] = useState(0)
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null)
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null)
  const [currentTime, setCurrentTime] = useState(0)

  useEffect(() => {
    return () => { if (capturedUrl) URL.revokeObjectURL(capturedUrl) }
  }, [capturedUrl])

  const stepBy = (delta: number) => {
    const v = videoRef.current
    if (!v) return
    v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + delta))
  }

  const ext = FRAME_FORMAT_OPTIONS.find((f) => f.value === format)?.ext ?? 'png'

  const setPreview = (blob: Blob) => {
    const nextUrl = URL.createObjectURL(blob)
    setCapturedUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return nextUrl })
    setCapturedBlob(blob)
  }

  const handleCaptureFrame = async () => {
    const v = videoRef.current
    if (!v) return
    try {
      setPreview(await captureCurrentFrameBlob(v, format))
      message.success(t('videoStudio.frameCaptured'))
    } catch {
      message.error(t('videoStudio.frameError'))
    }
  }

  const handleContactSheet = async () => {
    const grid = CONTACT_SHEET_GRIDS.find((g) => g.value === gridKey) ?? CONTACT_SHEET_GRIDS[1]
    setSheetBusy(true)
    setSheetProgress(0)
    try {
      const blob = await generateContactSheetBlob(srcUrl, grid.cols, grid.rows, format, setSheetProgress)
      setPreview(blob)
      message.success(t('videoStudio.sheetGenerated'))
    } catch {
      message.error(t('videoStudio.frameError'))
    } finally {
      setSheetBusy(false)
    }
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={13}>
        <Card size="small" title={`${t('videoStudio.previewTitle')} (${formatDuration(currentTime)})`}>
          <Space orientation="vertical" size="small" className="w-full">
            <video
              ref={videoRef}
              src={srcUrl}
              controls
              playsInline
              className="w-full max-h-[400px] rounded bg-black"
              onLoadedMetadata={(e) => onLoadedMetadata(e.currentTarget)}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            />
            <Space wrap size="small">
              {[-1, -0.1, 0.1, 1].map((delta) => (
                <Button key={delta} size="small" onClick={() => stepBy(delta)}>
                  {delta > 0 ? `+${delta}s` : `${delta}s`}
                </Button>
              ))}
            </Space>
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={11}>
        <Card size="small" title={t('videoStudio.captureControls')}>
          <Space orientation="vertical" size="middle" className="w-full">
            <Row gutter={[12, 12]}>
              <Col span={12}>
                <Text className="text-xs block mb-1">{t('videoStudio.imageFormat')}</Text>
                <Select value={format} onChange={setFormat} style={{ width: '100%' }} options={FRAME_FORMAT_OPTIONS} />
              </Col>
              <Col span={12}>
                <Text className="text-xs block mb-1">{t('videoStudio.gridLayout')}</Text>
                <Select value={gridKey} onChange={setGridKey} style={{ width: '100%' }} options={CONTACT_SHEET_GRIDS.map((g) => ({ value: g.value, label: t(g.labelKey) }))} />
              </Col>
            </Row>

            <Space wrap>
              <Button type="primary" icon={<CameraOutlined />} onClick={() => void handleCaptureFrame()}>
                {t('videoStudio.captureFrame')}
              </Button>
              <Button icon={<AppstoreOutlined />} loading={sheetBusy} onClick={() => void handleContactSheet()}>
                {t('videoStudio.createContactSheet')}
              </Button>
            </Space>

            {sheetBusy && <Progress percent={sheetProgress} status="active" />}

            {capturedUrl && capturedBlob && (
              <div className="flex flex-col gap-2">
                <img src={capturedUrl} alt={t('videoStudio.capturedFrameAlt')} className="w-full rounded border border-black/15 dark:border-white/15" />
                <Button
                  icon={<DownloadOutlined />}
                  onClick={() => downloadBlob(capturedBlob, `${stripExtension(meta.name)}-frame.${ext}`, format)}
                >
                  {t('common.download')} (.{ext})
                </Button>
              </div>
            )}
          </Space>
        </Card>
      </Col>
    </Row>
  )
}
