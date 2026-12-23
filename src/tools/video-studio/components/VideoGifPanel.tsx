import React, { useEffect, useRef, useState } from 'react'
import { Alert, Button, Card, Col, Input, InputNumber, Progress, Radio, Row, Select, Slider, Space, Switch, Typography, message } from 'antd'
import { FileGifOutlined, StopOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { GIF_COLOR_OPTIONS, GIF_ENGINE_OPTIONS, GIF_FPS_OPTIONS, GIF_MODE_OPTIONS, GIF_SPEED_OPTIONS, GIF_WIDTH_OPTIONS } from '../configs/gifPresets'
import { ASPECT_OPTIONS } from '../configs/videoPresets'
import type { GifEngine, GifPlaybackMode, VideoAspectPreset, VideoMetadata } from '../types/video'
import { exportVideoToGif } from '../utils/gifExporter'
import { formatDuration, stripExtension } from '../utils/videoFormat'
import { GifImagesMode } from './GifImagesMode'
import { GifResultCard } from './GifResultCard'

const { Text } = Typography

export interface VideoGifPanelProps {
  file?: File | null
  srcUrl?: string | null
  meta?: VideoMetadata | null
  onLoadedMetadata?: (video: HTMLVideoElement) => void
}

export const VideoGifPanel: React.FC<VideoGifPanelProps> = ({ file, srcUrl, meta, onLoadedMetadata }) => {
  const { t } = useTranslation()
  const videoRef = useRef<HTMLVideoElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const maxDuration = Math.max(0.5, Number((meta?.duration || 10).toFixed(1)))
  const [sourceMode, setSourceMode] = useState<'video' | 'images'>(srcUrl ? 'video' : 'images')
  const [range, setRange] = useState<[number, number]>([0, Math.min(5, maxDuration)])
  const [engine, setEngine] = useState<GifEngine>('fast')
  const [fps, setFps] = useState(10)
  const [width, setWidth] = useState(480)
  const [speed, setSpeed] = useState(1)
  const [mode, setMode] = useState<GifPlaybackMode>('normal')
  const [maxColors, setMaxColors] = useState<64 | 128 | 256>(256)
  const [aspect, setAspect] = useState<VideoAspectPreset>('original')
  const [loop, setLoop] = useState(true)
  const [captionTop, setCaptionTop] = useState('')
  const [captionBottom, setCaptionBottom] = useState('')
  const [busy, setBusy] = useState(false)
  const [statusKey, setStatusKey] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [gifResult, setGifResult] = useState<{ blob: Blob; url: string } | null>(null)

  useEffect(() => () => { if (gifResult) URL.revokeObjectURL(gifResult.url) }, [gifResult])

  const effectiveRange: [number, number] = [Math.min(range[0], maxDuration), Math.min(range[1], maxDuration)]
  const setStart = (v: number) => setRange([Math.max(0, Math.min(v, effectiveRange[1] - 0.2)), effectiveRange[1]])
  const setEnd = (v: number) => setRange([effectiveRange[0], Math.min(maxDuration, Math.max(v, effectiveRange[0] + 0.2))])

  const handleCreateGif = async () => {
    if (!srcUrl) return
    const ctrl = new AbortController(); abortRef.current = ctrl
    setBusy(true); setProgress(0); setStatusKey(null)
    try {
      const blob = await exportVideoToGif(srcUrl, {
        startTime: effectiveRange[0], endTime: effectiveRange[1], fps, width, speed,
        playbackMode: mode, maxColors, aspect, loop, engine, captionTop, captionBottom,
        onProgress: setProgress,
        onStatus: (s) => setStatusKey(s === 'loading_core' ? 'videoStudio.ffmpegLoading' : 'videoStudio.ffmpegConverting'),
        signal: ctrl.signal,
      }, file ?? undefined)
      const url = URL.createObjectURL(blob)
      setGifResult((prev) => { if (prev) URL.revokeObjectURL(prev.url); return { blob, url } })
      message.success(t('videoStudio.gifSuccess'))
    } catch (err) {
      message.error(err instanceof Error ? err.message : t('videoStudio.gifError'))
    } finally { setBusy(false); setStatusKey(null); abortRef.current = null }
  }

  return (
    <Space orientation="vertical" size="middle" className="w-full">
      <Radio.Group value={sourceMode} onChange={(e) => setSourceMode(e.target.value as 'video' | 'images')} optionType="button" buttonStyle="solid">
        <Radio.Button value="video" disabled={!srcUrl}>{t('videoStudio.gifSourceVideo')}</Radio.Button>
        <Radio.Button value="images">{t('videoStudio.gifSourceImages')}</Radio.Button>
      </Radio.Group>

      {sourceMode === 'images' || !srcUrl ? (
        <GifImagesMode />
      ) : (
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={13}>
            <Card size="small" title={t('videoStudio.previewTitle')}>
              <Space orientation="vertical" size="small" className="w-full">
                <video
                  ref={videoRef} src={srcUrl} controls playsInline muted className="w-full max-h-[400px] rounded bg-black"
                  onLoadedMetadata={(e) => {
                    onLoadedMetadata?.(e.currentTarget)
                    if (e.currentTarget.duration > 0) setRange([0, Math.min(5, Number(e.currentTarget.duration.toFixed(1)))])
                  }}
                />
                <Space wrap size="small">
                  <Button size="small" onClick={() => videoRef.current && setStart(Number(videoRef.current.currentTime.toFixed(1)))}>{t('videoStudio.gifSetStart')}</Button>
                  <Button size="small" onClick={() => videoRef.current && setEnd(Number(videoRef.current.currentTime.toFixed(1)))}>{t('videoStudio.gifSetEnd')}</Button>
                  <InputNumber size="small" min={0} max={maxDuration} step={0.1} value={effectiveRange[0]} onChange={(v) => v !== null && setStart(v)} style={{ width: 80 }} />
                  <Text type="secondary">→</Text>
                  <InputNumber size="small" min={0} max={maxDuration} step={0.1} value={effectiveRange[1]} onChange={(v) => v !== null && setEnd(v)} style={{ width: 80 }} />
                </Space>
              </Space>
            </Card>
          </Col>

          <Col xs={24} lg={11}>
            <Card size="small" title={t('videoStudio.gifSettings')}>
              <Space orientation="vertical" size="small" className="w-full">
                <div>
                  <div className="flex justify-between text-xs mb-1"><Text>{t('videoStudio.trimRange')}</Text><Text strong>{formatDuration(effectiveRange[0])} → {formatDuration(effectiveRange[1])}</Text></div>
                  <Slider range min={0} max={maxDuration} step={0.1} value={effectiveRange} onChange={(val) => {
                    const next = val as [number, number]
                    if (videoRef.current) videoRef.current.currentTime = next[0] !== effectiveRange[0] ? next[0] : next[1]
                    setRange(next)
                  }} />
                </div>
                <Row gutter={[10, 8]}>
                  <Col span={12}><Text className="text-xs block mb-1">{t('videoStudio.gifEngine')}</Text><Select value={engine} onChange={setEngine} style={{ width: '100%' }} options={GIF_ENGINE_OPTIONS.map((o) => ({ value: o.value, label: t(o.labelKey), disabled: o.value === 'hq' && !file }))} /></Col>
                  <Col span={12}><Text className="text-xs block mb-1">{t('videoStudio.gifMode')}</Text><Select value={mode} onChange={setMode} style={{ width: '100%' }} options={GIF_MODE_OPTIONS.filter((m) => engine === 'fast' || m.value !== 'boomerang').map((m) => ({ value: m.value, label: t(m.labelKey) }))} /></Col>
                  <Col span={8}><Text className="text-xs block mb-1">FPS</Text><Select value={fps} onChange={setFps} style={{ width: '100%' }} options={GIF_FPS_OPTIONS} /></Col>
                  <Col span={8}><Text className="text-xs block mb-1">{t('videoStudio.gifWidth')}</Text><Select value={width} onChange={setWidth} style={{ width: '100%' }} options={GIF_WIDTH_OPTIONS} /></Col>
                  <Col span={8}><Text className="text-xs block mb-1">{t('videoStudio.speed')}</Text><Select value={speed} onChange={setSpeed} style={{ width: '100%' }} options={GIF_SPEED_OPTIONS} /></Col>
                  <Col span={12}><Text className="text-xs block mb-1">{t('videoStudio.gifColors')}</Text><Select value={maxColors} onChange={setMaxColors} style={{ width: '100%' }} options={GIF_COLOR_OPTIONS.map((c) => ({ value: c.value, label: t(c.labelKey) }))} /></Col>
                  <Col span={12}><Text className="text-xs block mb-1">{t('videoStudio.aspectRatio')}</Text><Select value={aspect} onChange={setAspect} style={{ width: '100%' }} options={ASPECT_OPTIONS.map((a) => ({ value: a.value, label: t(a.labelKey) }))} /></Col>
                </Row>
                {engine === 'hq' && <Alert type="info" showIcon title={t('videoStudio.gifHqHint')} />}
                {engine === 'fast' && (
                  <Row gutter={8}>
                    <Col span={12}><Input size="small" placeholder={t('videoStudio.gifCaptionTop')} value={captionTop} onChange={(e) => setCaptionTop(e.target.value)} maxLength={60} /></Col>
                    <Col span={12}><Input size="small" placeholder={t('videoStudio.gifCaptionBottom')} value={captionBottom} onChange={(e) => setCaptionBottom(e.target.value)} maxLength={60} /></Col>
                  </Row>
                )}
                <Space size="small"><Switch checked={loop} onChange={setLoop} /><Text className="text-xs">{t('videoStudio.gifLoop')}</Text></Space>
                {busy && <div>{statusKey && <Text type="secondary" className="text-xs block mb-1">{t(statusKey)}</Text>}<Progress percent={progress} status="active" /></div>}
                <Space wrap>
                  <Button type="primary" icon={<FileGifOutlined />} loading={busy} onClick={() => void handleCreateGif()}>{t('videoStudio.createGifBtn')}</Button>
                  {busy && <Button danger icon={<StopOutlined />} onClick={() => abortRef.current?.abort()}>{t('common.cancel')}</Button>}
                </Space>
                {gifResult && <GifResultCard blob={gifResult.blob} url={gifResult.url} filename={`${stripExtension(meta?.name || 'video')}.gif`} />}
              </Space>
            </Card>
          </Col>
        </Row>
      )}
    </Space>
  )
}
