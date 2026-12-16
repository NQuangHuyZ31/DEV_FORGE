import React, { useEffect, useState } from 'react'
import { Button, Card, Col, Input, InputNumber, Row, Segmented, Select, Slider, Space, Switch, Typography } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { downloadBlob } from '@/core/utils/file'
import { BANNER_SIZE_PRESETS, FRAME_STYLE_OPTIONS, GRADIENT_PRESETS } from '../configs/imagePresets'
import type { BannerCreateOptions, FrameRenderOptions, FrameStyle } from '../types/imageStudio'
import { renderFramedImage, renderGeneratedBanner } from '../utils/frameRenderer'
import { ImageAlignmentControls } from './ImageAlignmentControls'
import { ImageDropzone } from './ImageDropzone'

const { Text } = Typography

export const FrameCreatorPanel: React.FC = () => {
  const [mode, setMode] = useState<'frame' | 'create'>('frame')
  const [srcUrl, setSrcUrl] = useState('')
  const [frameOpts, setFrameOpts] = useState<FrameRenderOptions>({
    style: 'macos', padding: 40, radius: 14, shadow: true, background: GRADIENT_PRESETS[0].value, title: 'devforge.app', caption: 'DevForge Snapshot', removeCenterWhite: true, whiteTolerance: 35, zoom: 100, offsetX: 0, offsetY: 0,
  })
  const [bannerOpts, setBannerOpts] = useState<BannerCreateOptions>({
    width: 1200, height: 630, background: GRADIENT_PRESETS[1].value, badge: 'DevForge Studio', title: 'Build Faster with DevForge', subtitle: 'Client-side developer utilities & API cockpit', textColor: '#ffffff',
  })
  const [preview, setPreview] = useState<{ dataUrl: string; blob: Blob } | null>(null)

  useEffect(() => {
    let active = true
    const run = mode === 'create'
      ? renderGeneratedBanner(bannerOpts)
      : srcUrl ? renderFramedImage(srcUrl, frameOpts) : Promise.resolve(null)
    void run.then((res) => { if (active) setPreview(res) }).catch(() => { if (active) setPreview(null) })
    return () => { active = false }
  }, [mode, srcUrl, frameOpts, bannerOpts])

  return (
    <Row gutter={[16, 16]} className="mt-4">
      <Col xs={24} lg={10}>
        <Card title={<Text strong>Frame &amp; Image Creator</Text>}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Segmented block value={mode} onChange={(v) => setMode(v as 'frame' | 'create')} options={[{ label: 'Add Frame to Image', value: 'frame' }, { label: 'Create New Image', value: 'create' }]} />
            {mode === 'frame' ? (
              <>
                <ImageDropzone onFilesSelected={([file]) => setSrcUrl(URL.createObjectURL(file))} />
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
              </>
            ) : (
              <>
                <Space wrap size={4}>
                  {BANNER_SIZE_PRESETS.map((p) => (
                    <Button key={p.label} size="small" onClick={() => setBannerOpts((b) => ({ ...b, width: p.width, height: p.height }))}>{p.label}</Button>
                  ))}
                </Space>
                <Row gutter={8}>
                  <Col span={12}><InputNumber min={64} max={4000} value={bannerOpts.width} onChange={(v) => setBannerOpts((b) => ({ ...b, width: Number(v) || 1200 }))} style={{ width: '100%' }} addonBefore="W" /></Col>
                  <Col span={12}><InputNumber min={64} max={4000} value={bannerOpts.height} onChange={(v) => setBannerOpts((b) => ({ ...b, height: Number(v) || 630 }))} style={{ width: '100%' }} addonBefore="H" /></Col>
                </Row>
                <Input value={bannerOpts.badge} onChange={(e) => setBannerOpts((b) => ({ ...b, badge: e.target.value }))} placeholder="Badge / Tag" />
                <Input value={bannerOpts.title} onChange={(e) => setBannerOpts((b) => ({ ...b, title: e.target.value }))} placeholder="Main headline..." />
                <Input value={bannerOpts.subtitle} onChange={(e) => setBannerOpts((b) => ({ ...b, subtitle: e.target.value }))} placeholder="Subtitle..." />
              </>
            )}
            <Space wrap size={4}>
              {GRADIENT_PRESETS.map((g) => (
                <Button key={g.label} size="small" onClick={() => mode === 'frame' ? setFrameOpts((p) => ({ ...p, background: g.value })) : setBannerOpts((b) => ({ ...b, background: g.value }))}>
                  {g.label}
                </Button>
              ))}
            </Space>
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={14}>
        <Card
          title={<Text strong>Mockup / Generated Image Preview</Text>}
          extra={<Button size="small" type="primary" disabled={!preview} icon={<DownloadOutlined />} onClick={() => preview && downloadBlob(preview.blob, `devforge-${mode}.png`, 'image/png')}>Download PNG</Button>}
        >
          {preview ? (
            <img src={preview.dataUrl} alt="Framed preview" className="max-w-full rounded border border-black/10 dark:border-white/10" style={{ maxHeight: 440 }} />
          ) : (
            <div className="py-16 text-center opacity-60">Upload a screenshot to wrap it in a macOS/Browser/Phone frame</div>
          )}
        </Card>
      </Col>
    </Row>
  )
}
