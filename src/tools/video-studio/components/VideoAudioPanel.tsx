import React, { useEffect, useRef, useState } from 'react'
import { Alert, Button, Card, Col, Progress, Radio, Row, Space, Tag, Typography, message } from 'antd'
import { CustomerServiceOutlined, DownloadOutlined, StopOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { downloadBlob } from '@/core/utils/file'
import type { VideoMetadata } from '../types/video'
import { extractAudioToWav } from '../utils/audioWavExporter'
import { convertWithFFmpeg } from '../utils/ffmpegConverter'
import { formatVideoSize, stripExtension } from '../utils/videoFormat'
import { ClipRangeControls } from './ClipRangeControls'

const { Text } = Typography
type OutputFormat = 'wav' | 'mp3' | 'mp4'

export interface VideoAudioPanelProps {
  file: File
  srcUrl: string
  meta: VideoMetadata
  onLoadedMetadata: (video: HTMLVideoElement) => void
}

export const VideoAudioPanel: React.FC<VideoAudioPanelProps> = ({ file, srcUrl, meta, onLoadedMetadata }) => {
  const { t } = useTranslation()
  const videoRef = useRef<HTMLVideoElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const maxDuration = Math.max(0.5, Number((meta.duration || 10).toFixed(1)))
  const [format, setFormat] = useState<OutputFormat>('wav')
  const [range, setRange] = useState<[number, number]>([0, maxDuration])
  const [busy, setBusy] = useState(false)
  const [statusKey, setStatusKey] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<{ blob: Blob; url: string; ext: OutputFormat; mimeType: string } | null>(null)

  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url) }, [result])

  const effectiveRange: [number, number] = [Math.min(range[0], maxDuration), Math.min(range[1], maxDuration)]

  const handleConvert = async () => {
    const controller = new AbortController()
    abortRef.current = controller
    setBusy(true); setProgress(0); setStatusKey(null)
    try {
      let blob: Blob; let ext: OutputFormat; let mimeType: string
      if (format === 'wav') {
        blob = await extractAudioToWav(file, effectiveRange[0], effectiveRange[1])
        ext = 'wav'; mimeType = 'audio/wav'; setProgress(100)
      } else {
        const res = await convertWithFFmpeg(
          file, format, effectiveRange[0], effectiveRange[1], setProgress,
          (st) => setStatusKey(st === 'loading_core' ? 'videoStudio.ffmpegLoading' : 'videoStudio.ffmpegConverting'),
          controller.signal,
        )
        blob = res.blob; ext = res.extension; mimeType = res.mimeType
      }
      const url = URL.createObjectURL(blob)
      setResult((prev) => { if (prev) URL.revokeObjectURL(prev.url); return { blob, url, ext, mimeType } })
      message.success(t('videoStudio.convertSuccess'))
    } catch (err) {
      const msg = err instanceof Error && err.message === 'NO_AUDIO_TRACK' ? t('videoStudio.noAudioTrack') : err instanceof Error ? err.message : t('videoStudio.convertError')
      message.error(msg)
    } finally { setBusy(false); setStatusKey(null); abortRef.current = null }
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={13}>
        <Card size="small" title={t('videoStudio.previewTitle')}>
          <video
            ref={videoRef} src={srcUrl} controls playsInline className="w-full max-h-[400px] rounded bg-black"
            onLoadedMetadata={(e) => {
              onLoadedMetadata(e.currentTarget)
              if (e.currentTarget.duration > 0) setRange([0, Number(e.currentTarget.duration.toFixed(1))])
            }}
          />
        </Card>
      </Col>

      <Col xs={24} lg={11}>
        <Card size="small" title={t('videoStudio.audioConvertTitle')}>
          <Space orientation="vertical" size="middle" className="w-full">
            <div>
              <Text className="text-xs block mb-2">{t('videoStudio.outputFormat')}</Text>
              <Radio.Group value={format} onChange={(e) => setFormat(e.target.value as OutputFormat)} optionType="button" buttonStyle="solid">
                <Radio.Button value="wav">WAV ({t('videoStudio.fastLabel')})</Radio.Button>
                <Radio.Button value="mp3">MP3 (FFmpeg)</Radio.Button>
                <Radio.Button value="mp4">MP4 H.264 (FFmpeg)</Radio.Button>
              </Radio.Group>
            </div>
            {format !== 'wav' && <Alert type="info" showIcon title={t('videoStudio.ffmpegHint')} />}
            {format === 'wav' && file.size > 150 * 1024 * 1024 && <Alert type="warning" showIcon title={t('videoStudio.wavLargeFileHint')} />}
            <ClipRangeControls range={effectiveRange} maxDuration={maxDuration} videoRef={videoRef} onChange={setRange} />
            {busy && <div>{statusKey && <Text type="secondary" className="text-xs block mb-1">{t(statusKey)}</Text>}<Progress percent={progress} status="active" /></div>}
            <Space wrap>
              <Button type="primary" icon={<CustomerServiceOutlined />} loading={busy} onClick={() => void handleConvert()}>
                {t('videoStudio.convertBtn', { format: format.toUpperCase() })}
              </Button>
              {busy && format !== 'wav' && <Button danger icon={<StopOutlined />} onClick={() => abortRef.current?.abort()}>{t('common.cancel')}</Button>}
            </Space>
            {result && (
              <Card size="small">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <Space size={4}>
                    <Tag color="green" className="!m-0">{result.ext.toUpperCase()}</Tag>
                    <Text strong className="text-xs">{formatVideoSize(result.blob.size)}</Text>
                  </Space>
                  <Button size="small" type="primary" icon={<DownloadOutlined />} onClick={() => downloadBlob(result.blob, `${stripExtension(meta.name)}.${result.ext}`, result.mimeType)}>
                    {t('common.download')}
                  </Button>
                </div>
                {result.ext === 'mp4'
                  ? <video src={result.url} controls playsInline className="w-full max-h-[240px] rounded bg-black mt-2" />
                  : <audio src={result.url} controls className="w-full mt-2" />}
              </Card>
            )}
          </Space>
        </Card>
      </Col>
    </Row>
  )
}
