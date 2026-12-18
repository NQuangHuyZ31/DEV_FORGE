import React, { useEffect, useState } from 'react'
import { Button, Card, Col, Input, Row, Select, Slider, Space, Switch, Typography } from 'antd'
import { DownloadOutlined, SendOutlined } from '@ant-design/icons'
import { downloadBlob } from '@/core/utils/file'
import type { CloudStorageProvider } from '@/tools/integrations/types/integration'
import { FRAME_STYLE_OPTIONS, GRADIENT_PRESETS, IDLE_PROCESS_STATE } from '../configs/imagePresets'
import { useDebouncedValue, useManagedSrcUrl } from '../hooks/useDebouncedObjectUrl'
import type { FrameRenderOptions, FrameStyle, ImageStudioTargetTab } from '../types/imageStudio'
import { renderFramedImage } from '../utils/frameRenderer'
import { revokeObjectUrl } from '../utils/memoryHelpers'
import { ImageAlignmentControls } from './ImageAlignmentControls'
import { ImageDropzone } from './ImageDropzone'
import { ImageProcessBar, type ImageProcessState } from './ImageProcessBar'
import { UploadToCloudButton } from './UploadToCloudButton'

const { Text } = Typography

export interface FrameCreatorPanelProps {
  initialFile?: File
  onSendToTab?: (tab: ImageStudioTargetTab, blob: Blob, name: string) => void
  cloudProviders?: CloudStorageProvider[]
}

export const FrameCreatorPanel: React.FC<FrameCreatorPanelProps> = ({ initialFile, onSendToTab, cloudProviders = [] }) => {
  const { srcUrl, setFromFile } = useManagedSrcUrl(initialFile)
  const [frameOpts, setFrameOpts] = useState<FrameRenderOptions>({
    style: 'macos', padding: 40, radius: 14, shadow: true, background: GRADIENT_PRESETS[0].value,
    title: 'devforge.app', caption: 'DevForge Snapshot', removeCenterWhite: true, whiteTolerance: 35, zoom: 100, offsetX: 0, offsetY: 0,
  })
  const debouncedOpts = useDebouncedValue(frameOpts, 150)
  const [exporting, setExporting] = useState(false)
  const [processState, setProcessState] = useState<ImageProcessState>(IDLE_PROCESS_STATE)
  const [preview, setPreview] = useState<{ previewUrl: string; blob: Blob } | null>(null)

  useEffect(() => {
    if (!srcUrl) return
    const controller = new AbortController()
    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) setProcessState({ active: true, percent: 45, stage: 'Rendering frame preview...' })
    })
    void renderFramedImage(srcUrl, debouncedOpts, 'image/png', { previewMaxDim: 1080, signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) { revokeObjectUrl(res.previewUrl); return }
        setPreview(res); setProcessState(IDLE_PROCESS_STATE)
      })
      .catch(() => {
        if (!controller.signal.aborted) { setPreview(null); setProcessState(IDLE_PROCESS_STATE) }
      })
    return () => { controller.abort() }
  }, [srcUrl, debouncedOpts])

  useEffect(() => () => revokeObjectUrl(preview?.previewUrl), [preview])
  useEffect(() => () => revokeObjectUrl(frameOpts.customFrameUrl), [frameOpts.customFrameUrl])

  const runFullResExport = async (onReady: (blob: Blob) => void) => {
    if (!srcUrl || exporting) return
    setExporting(true); setProcessState({ active: true, percent: 55, stage: 'Exporting full-resolution framed PNG...' })
    try {
      const full = await renderFramedImage(srcUrl, frameOpts, 'image/png')
      revokeObjectUrl(full.previewUrl)
      onReady(full.blob)
    } finally {
      setExporting(false); setProcessState(IDLE_PROCESS_STATE)
    }
  }

  return (
    <Row gutter={[16, 16]} className="mt-4">
      <Col xs={24} lg={10}>
        <Card title={<Text strong>Add Frame to Image</Text>}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <ImageDropzone onFilesSelected={([file]) => setFromFile(file)} />
            <Select value={frameOpts.style} onChange={(v: FrameStyle) => setFrameOpts((p) => ({ ...p, style: v }))} style={{ width: '100%' }} options={FRAME_STYLE_OPTIONS} />
            {frameOpts.style === 'custom' && (
              <>
                <ImageDropzone hint="Upload PNG / JPG / SVG frame overlay" onFilesSelected={([file]) => setFrameOpts((p) => ({ ...p, customFrameUrl: URL.createObjectURL(file), padding: 0 }))} />
                <div className="flex items-center justify-between"><Text className="text-xs">Remove Center White (for JPG frames)</Text><Switch checked={frameOpts.removeCenterWhite !== false} onChange={(v) => setFrameOpts((p) => ({ ...p, removeCenterWhite: v }))} size="small" /></div>
                {frameOpts.removeCenterWhite !== false && <div><Text className="text-xs">White Tolerance ({frameOpts.whiteTolerance ?? 35})</Text><Slider min={5} max={90} value={frameOpts.whiteTolerance ?? 35} onChange={(v) => setFrameOpts((p) => ({ ...p, whiteTolerance: v }))} /></div>}
              </>
            )}
            <ImageAlignmentControls zoom={frameOpts.zoom ?? 100} offsetX={frameOpts.offsetX ?? 0} offsetY={frameOpts.offsetY ?? 0} onChange={(patch) => setFrameOpts((p) => ({ ...p, ...patch }))} />
            <Input value={frameOpts.title} onChange={(e) => setFrameOpts((p) => ({ ...p, title: e.target.value }))} placeholder="Window / Browser title..." />
            {frameOpts.style === 'polaroid' && <Input value={frameOpts.caption} onChange={(e) => setFrameOpts((p) => ({ ...p, caption: e.target.value }))} placeholder="Polaroid caption..." />}
            <div><Text className="text-xs">Padding ({frameOpts.padding}px)</Text><Slider min={0} max={96} value={frameOpts.padding} onChange={(v) => setFrameOpts((p) => ({ ...p, padding: v }))} /></div>
            <div className="flex items-center justify-between"><Text>Drop Shadow</Text><Switch checked={frameOpts.shadow} onChange={(v) => setFrameOpts((p) => ({ ...p, shadow: v }))} size="small" /></div>
            <Space wrap size={4}>
              {GRADIENT_PRESETS.map((g) => (
                <Button key={g.label} size="small" onClick={() => setFrameOpts((p) => ({ ...p, background: g.value }))}>{g.label}</Button>
              ))}
            </Space>
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={14}>
        <div className="lg:sticky lg:top-20">
        <Card
          title={<Text strong>Framed Image Preview</Text>}
          extra={
            <Space size="small" wrap>
              {preview && onSendToTab && (
                <>
                  <Button size="small" loading={exporting} icon={<SendOutlined />} onClick={() => void runFullResExport((blob) => onSendToTab('editor', blob, 'framed.png'))}>Crop &amp; Filters</Button>
                  <Button size="small" loading={exporting} icon={<SendOutlined />} onClick={() => void runFullResExport((blob) => onSendToTab('compress', blob, 'framed.png'))}>Compress</Button>
                </>
              )}
              <UploadToCloudButton
                providers={cloudProviders}
                disabled={!preview || exporting}
                onGetPayload={async () => {
                  let payload: { blob: Blob; filename: string } | null = null
                  await runFullResExport((blob) => { payload = { blob, filename: 'devforge-framed.png' } })
                  return payload
                }}
              />
              <Button size="small" type="primary" loading={exporting} disabled={!preview} icon={<DownloadOutlined />} onClick={() => void runFullResExport((blob) => downloadBlob(blob, 'devforge-framed.png', 'image/png'))}>Download PNG</Button>
            </Space>
          }
        >
          <ImageProcessBar state={processState} />
          {preview ? (
            <img src={preview.previewUrl} alt="Framed preview" className="max-w-full rounded border border-black/10 dark:border-white/10" style={{ maxHeight: 440 }} />
          ) : (
            <div className="py-16 text-center opacity-60">Upload an image to wrap it in a macOS, Browser, Phone, Polaroid, or custom frame</div>
          )}
        </Card>
        </div>
      </Col>
    </Row>
  )
}
