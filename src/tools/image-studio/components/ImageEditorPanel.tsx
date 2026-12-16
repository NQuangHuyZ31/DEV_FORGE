import React, { useEffect, useState } from 'react'
import { Button, Card, Col, Input, Row, Select, Slider, Space, Tag, Typography } from 'antd'
import { DownloadOutlined, RotateLeftOutlined, RotateRightOutlined, SwapOutlined } from '@ant-design/icons'
import { downloadBlob } from '@/core/utils/file'
import { CROP_RATIOS, FORMAT_OPTIONS, SHAPE_MASK_OPTIONS } from '../configs/imagePresets'
import type { CropAspectRatio, EditorFilterOptions, ImageOutputFormat, ImageShapeMask, WatermarkPosition } from '../types/imageStudio'
import { renderEditedImage } from '../utils/canvasProcessor'
import { ImageAlignmentControls } from './ImageAlignmentControls'
import { ImageDropzone } from './ImageDropzone'

const { Text } = Typography

const INITIAL_OPTS: EditorFilterOptions = {
  rotate: 0, flipH: false, flipV: false, cropRatio: 'original', shape: 'none', zoom: 100, offsetX: 0, offsetY: 0,
  brightness: 100, contrast: 100, saturate: 100, grayscale: 0, blur: 0,
  watermarkText: '', watermarkPosition: 'bottom-right', watermarkOpacity: 70, watermarkColor: '#ffffff',
}

export const ImageEditorPanel: React.FC = () => {
  const [srcUrl, setSrcUrl] = useState('')
  const [fileName, setFileName] = useState('edited-image')
  const [opts, setOpts] = useState<EditorFilterOptions>(INITIAL_OPTS)
  const [format, setFormat] = useState<ImageOutputFormat>('image/png')
  const [preview, setPreview] = useState<{ dataUrl: string; blob: Blob; width: number; height: number } | null>(null)

  useEffect(() => {
    if (!srcUrl) return
    let active = true
    void renderEditedImage(srcUrl, opts, format).then((res) => {
      if (active) setPreview(res)
    }).catch(() => { if (active) setPreview(null) })
    return () => { active = false }
  }, [srcUrl, opts, format])

  return (
    <Row gutter={[16, 16]} className="mt-4">
      <Col xs={24} lg={10}>
        <Card title={<Text strong>Crop, Transform &amp; Watermark</Text>} extra={<Button size="small" onClick={() => setOpts(INITIAL_OPTS)}>Reset</Button>}>
          <Space direction="vertical" style={{ width: '100%' }} size="small">
            <ImageDropzone onFilesSelected={([file]) => { setFileName(file.name.replace(/\.[^.]+$/, '')); setSrcUrl(URL.createObjectURL(file)) }} />
            <Space wrap>
              <Button size="small" icon={<RotateLeftOutlined />} onClick={() => setOpts((p) => ({ ...p, rotate: (p.rotate - 90) % 360 }))}>-90°</Button>
              <Button size="small" icon={<RotateRightOutlined />} onClick={() => setOpts((p) => ({ ...p, rotate: (p.rotate + 90) % 360 }))}>+90°</Button>
              <Button size="small" type={opts.flipH ? 'primary' : 'default'} icon={<SwapOutlined />} onClick={() => setOpts((p) => ({ ...p, flipH: !p.flipH }))}>Flip H</Button>
              <Button size="small" type={opts.flipV ? 'primary' : 'default'} onClick={() => setOpts((p) => ({ ...p, flipV: !p.flipV }))}>Flip V</Button>
            </Space>
            <Row gutter={8}>
              <Col span={12}>
                <Text strong>Shape Mask:</Text>
                <Select aria-label="Shape Mask" value={opts.shape} onChange={(v: ImageShapeMask) => setOpts((p) => ({ ...p, shape: v }))} style={{ width: '100%', marginTop: 4 }} options={SHAPE_MASK_OPTIONS} />
              </Col>
              <Col span={12}>
                <Text strong>Crop Ratio:</Text>
                <Select aria-label="Crop Aspect Ratio" value={opts.cropRatio} onChange={(v: CropAspectRatio) => setOpts((p) => ({ ...p, cropRatio: v }))} style={{ width: '100%', marginTop: 4 }} options={CROP_RATIOS} />
              </Col>
            </Row>
            <ImageAlignmentControls zoom={opts.zoom} offsetX={opts.offsetX} offsetY={opts.offsetY} onChange={(patch) => setOpts((p) => ({ ...p, ...patch }))} />
            <div><Text className="text-xs">Brightness ({opts.brightness}%)</Text><Slider min={50} max={160} value={opts.brightness} onChange={(v) => setOpts((p) => ({ ...p, brightness: v }))} /></div>
            <div><Text className="text-xs">Contrast ({opts.contrast}%)</Text><Slider min={50} max={160} value={opts.contrast} onChange={(v) => setOpts((p) => ({ ...p, contrast: v }))} /></div>
            <div><Text className="text-xs">Grayscale ({opts.grayscale}%)</Text><Slider min={0} max={100} value={opts.grayscale} onChange={(v) => setOpts((p) => ({ ...p, grayscale: v }))} /></div>
            <div><Text className="text-xs">Blur ({opts.blur}px)</Text><Slider min={0} max={10} value={opts.blur} onChange={(v) => setOpts((p) => ({ ...p, blur: v }))} /></div>
            <Input value={opts.watermarkText} onChange={(e) => setOpts((p) => ({ ...p, watermarkText: e.target.value }))} placeholder="Watermark text (e.g. © DevForge)" />
            <Row gutter={8}>
              <Col span={16}>
                <Select
                  size="small"
                  value={opts.watermarkPosition}
                  onChange={(v: WatermarkPosition) => setOpts((p) => ({ ...p, watermarkPosition: v }))}
                  style={{ width: '100%' }}
                  options={['bottom-right', 'bottom-left', 'top-right', 'top-left', 'center'].map((v) => ({ value: v, label: v }))}
                />
              </Col>
              <Col span={8}>
                <Input size="small" type="color" value={opts.watermarkColor} onChange={(e) => setOpts((p) => ({ ...p, watermarkColor: e.target.value }))} style={{ padding: 2 }} />
              </Col>
            </Row>
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={14}>
        <Card
          title={<Space><Text strong>Live Editor Preview</Text>{preview && <Tag>{preview.width}×{preview.height}</Tag>}</Space>}
          extra={
            <Space>
              <Select size="small" value={format} onChange={setFormat} options={FORMAT_OPTIONS} />
              <Button size="small" type="primary" disabled={!preview} icon={<DownloadOutlined />} onClick={() => preview && downloadBlob(preview.blob, `${fileName}.${format.split('/')[1]}`, format)}>
                Export
              </Button>
            </Space>
          }
        >
          {preview ? (
            <div
              className="inline-flex rounded border border-black/10 dark:border-white/10 overflow-hidden"
              style={{
                backgroundImage:
                  'linear-gradient(45deg, rgba(148,163,184,0.22) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.22) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,0.22) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,0.22) 75%)',
                backgroundSize: '16px 16px',
                backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
              }}
            >
              <img src={preview.dataUrl} alt="Edited preview" className="max-w-full block" style={{ maxHeight: 420 }} />
            </div>
          ) : (
            <div className="py-16 text-center opacity-60">Upload an image on the left to crop, filter, or watermark</div>
          )}
        </Card>
      </Col>
    </Row>
  )
}
