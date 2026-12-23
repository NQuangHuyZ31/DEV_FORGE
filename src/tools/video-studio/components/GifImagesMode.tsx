import React, { useEffect, useRef, useState } from 'react'
import { Button, Card, Col, Input, InputNumber, List, Progress, Row, Select, Space, Switch, Typography, Upload, message } from 'antd'
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, FileGifOutlined, PictureOutlined, StopOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { GIF_COLOR_OPTIONS, GIF_MODE_OPTIONS, GIF_TRANSITION_OPTIONS, GIF_WIDTH_OPTIONS } from '../configs/gifPresets'
import type { GifPlaybackMode, GifTransition } from '../types/video'
import { exportImagesToGif } from '../utils/gifExporter'
import { GifResultCard } from './GifResultCard'

const { Text } = Typography

export const GifImagesMode: React.FC = () => {
  const { t } = useTranslation()
  const abortRef = useRef<AbortController | null>(null)
  const [files, setFiles] = useState<File[]>([])
  const [width, setWidth] = useState(480)
  const [delayMs, setDelayMs] = useState(350)
  const [maxColors, setMaxColors] = useState<64 | 128 | 256>(256)
  const [mode, setMode] = useState<GifPlaybackMode>('normal')
  const [transition, setTransition] = useState<GifTransition>('fade')
  const [loop, setLoop] = useState(true)
  const [captionTop, setCaptionTop] = useState('')
  const [captionBottom, setCaptionBottom] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null)

  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url) }, [result])

  const move = (idx: number, delta: -1 | 1) => setFiles((prev) => {
    const next = [...prev]; const target = idx + delta
    if (target < 0 || target >= next.length) return prev
    ;[next[idx], next[target]] = [next[target], next[idx]]
    return next
  })

  const handleCreate = async () => {
    if (files.length === 0) { message.warning(t('videoStudio.gifImagesEmpty')); return }
    const ctrl = new AbortController(); abortRef.current = ctrl
    setBusy(true); setProgress(0)
    try {
      const blob = await exportImagesToGif(files, {
        width, delayMs, maxColors, loop, playbackMode: mode, transition, captionTop, captionBottom, onProgress: setProgress, signal: ctrl.signal,
      })
      const url = URL.createObjectURL(blob)
      setResult((prev) => { if (prev) URL.revokeObjectURL(prev.url); return { blob, url } })
      message.success(t('videoStudio.gifSuccess'))
    } catch (err) {
      message.error(err instanceof Error ? err.message : t('videoStudio.gifError'))
    } finally { setBusy(false); abortRef.current = null }
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={13}>
        <Card size="small" title={`${t('videoStudio.gifPickImages')} (${files.length})`}>
          <Space orientation="vertical" size="small" className="w-full">
            <Upload
              multiple accept="image/*" showUploadList={false}
              beforeUpload={(f) => { setFiles((prev) => [...prev, f]); return false }}
            >
              <Button icon={<PictureOutlined />}>{t('videoStudio.gifPickImages')}</Button>
            </Upload>
            {files.length > 0 && (
              <List
                size="small" bordered dataSource={files}
                renderItem={(f, i) => (
                  <List.Item
                    actions={[
                      <Button key="up" size="small" icon={<ArrowUpOutlined />} disabled={i === 0} onClick={() => move(i, -1)} />,
                      <Button key="dn" size="small" icon={<ArrowDownOutlined />} disabled={i === files.length - 1} onClick={() => move(i, 1)} />,
                      <Button key="del" size="small" danger icon={<DeleteOutlined />} onClick={() => setFiles((p) => p.filter((_, x) => x !== i))} />,
                    ]}
                  >
                    <Text ellipsis className="text-xs max-w-[220px]">{i + 1}. {f.name}</Text>
                  </List.Item>
                )}
              />
            )}
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={11}>
        <Card size="small" title={t('videoStudio.gifSettings')}>
          <Space orientation="vertical" size="small" className="w-full">
            <Row gutter={[12, 8]}>
              <Col span={12}><Text className="text-xs block mb-1">{t('videoStudio.gifWidth')}</Text><Select value={width} onChange={setWidth} style={{ width: '100%' }} options={GIF_WIDTH_OPTIONS} /></Col>
              <Col span={12}><Text className="text-xs block mb-1">{t('videoStudio.gifFrameDelay')}</Text><InputNumber min={50} max={3000} step={50} value={delayMs} onChange={(v) => setDelayMs(Number(v) || 350)} style={{ width: '100%' }} /></Col>
              <Col span={12}><Text className="text-xs block mb-1">{t('videoStudio.gifMode')}</Text><Select value={mode} onChange={setMode} style={{ width: '100%' }} options={GIF_MODE_OPTIONS.map((m) => ({ value: m.value, label: t(m.labelKey) }))} /></Col>
              <Col span={12}><Text className="text-xs block mb-1">{t('videoStudio.gifColors')}</Text><Select value={maxColors} onChange={setMaxColors} style={{ width: '100%' }} options={GIF_COLOR_OPTIONS.map((c) => ({ value: c.value, label: t(c.labelKey) }))} /></Col>
              <Col span={24}><Text className="text-xs block mb-1">{t('videoStudio.gifTransition')}</Text><Select value={transition} onChange={setTransition} style={{ width: '100%' }} options={GIF_TRANSITION_OPTIONS.map((tr) => ({ value: tr.value, label: t(tr.labelKey) }))} /></Col>
            </Row>
            <Input size="small" placeholder={t('videoStudio.gifCaptionTop')} value={captionTop} onChange={(e) => setCaptionTop(e.target.value)} maxLength={60} />
            <Input size="small" placeholder={t('videoStudio.gifCaptionBottom')} value={captionBottom} onChange={(e) => setCaptionBottom(e.target.value)} maxLength={60} />
            <Space size="small"><Switch checked={loop} onChange={setLoop} /><Text className="text-xs">{t('videoStudio.gifLoop')}</Text></Space>
            {busy && <Progress percent={progress} status="active" />}
            <Space wrap>
              <Button type="primary" icon={<FileGifOutlined />} loading={busy} onClick={() => void handleCreate()}>{t('videoStudio.createGifBtn')}</Button>
              {busy && <Button danger icon={<StopOutlined />} onClick={() => abortRef.current?.abort()}>{t('common.cancel')}</Button>}
            </Space>
            {result && <GifResultCard blob={result.blob} url={result.url} filename="slideshow.gif" />}
          </Space>
        </Card>
      </Col>
    </Row>
  )
}
