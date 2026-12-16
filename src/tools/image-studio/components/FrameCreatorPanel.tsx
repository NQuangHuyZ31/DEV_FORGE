import React, { useEffect, useMemo, useState } from 'react'
import { Button, Card, Col, Input, Row, Select, Slider, Space, Switch, Typography } from 'antd'
import { DownloadOutlined, SendOutlined } from '@ant-design/icons'
import { downloadBlob } from '@/core/utils/file'
import { FRAME_STYLE_OPTIONS, GRADIENT_PRESETS } from '../configs/imagePresets'
import type { FrameRenderOptions, FrameStyle, ImageStudioTargetTab } from '../types/imageStudio'
import { renderFramedImage } from '../utils/frameRenderer'
import { ImageAlignmentControls } from './ImageAlignmentControls'
import { ImageDropzone } from './ImageDropzone'

const { Text } = Typography

export interface FrameCreatorPanelProps {
  initialFile?: File
  onSendToTab?: (tab: ImageStudioTargetTab, blob: Blob, name: string) => void
}

export const FrameCreatorPanel: React.FC<FrameCreatorPanelProps> = ({ initialFile, onSendToTab }) => {
  const [localSrcUrl, setLocalSrcUrl] = useState('')
  const [frameOpts, setFrameOpts] = useState<FrameRenderOptions>({
    style: 'macos', padding: 40, radius: 14, shadow: true, background: GRADIENT_PRESETS[0].value,
    title: 'devforge.app', caption: 'DevForge Snapshot', removeCenterWhite: true, whiteTolerance: 35, zoom: 100, offsetX: 0, offsetY: 0,
  })
  const [preview, setPreview] = useState<{ dataUrl: string; blob: Blob } | null>(null)

  const initialUrl = useMemo(() => (initialFile ? URL.createObjectURL(initialFile) : ''), [initialFile])
  const srcUrl = localSrcUrl || initialUrl

  useEffect(() => {
    if (!srcUrl) return
    let active = true
    void renderFramedImage(srcUrl, frameOpts).then((res) => { if (active) setPreview(res) }).catch(() => { if (active) setPreview(null) })
    return () => { active = false }
  }, [srcUrl, frameOpts])

  return (
    <Row gutter={[16, 16]} className="mt-4">
      <Col xs={24} lg={10}>
        <Card title={<Text strong>Add Frame to Image</Text>}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <ImageDropzone onFilesSelected={([file]) => setLocalSrcUrl(URL.createObjectURL(file))} />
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
        <Card
          title={<Text strong>Framed Image Preview</Text>}
          extra={
            <Space size="small" wrap>
              {preview && onSendToTab && (
                <Button size="small" icon={<SendOutlined />} onClick={() => onSendToTab('compress', preview.blob, 'framed.png')}>Compress</Button>
              )}
              <Button size="small" type="primary" disabled={!preview} icon={<DownloadOutlined />} onClick={() => preview && downloadBlob(preview.blob, 'devforge-framed.png', 'image/png')}>Download PNG</Button>
            </Space>
          }
        >
          {preview ? (
            <img src={preview.dataUrl} alt="Framed preview" className="max-w-full rounded border border-black/10 dark:border-white/10" style={{ maxHeight: 440 }} />
          ) : (
            <div className="py-16 text-center opacity-60">Upload an image to wrap it in a macOS, Browser, Phone, Polaroid, or custom frame</div>
          )}
        </Card>
      </Col>
    </Row>
  )
}
