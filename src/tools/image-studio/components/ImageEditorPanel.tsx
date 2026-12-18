import React, { useEffect, useState } from 'react'
import { Button, Card, Col, Input, Row, Select, Space, Switch, Tag, Typography } from 'antd'
import { DownloadOutlined, RotateLeftOutlined, RotateRightOutlined, SendOutlined, SwapOutlined } from '@ant-design/icons'
import { downloadBlob } from '@/core/utils/file'
import type { CloudStorageProvider } from '@/tools/integrations/types/integration'
import { CHECKERBOARD_BG_STYLE, CROP_RATIOS, FORMAT_OPTIONS, IDLE_PROCESS_STATE, INITIAL_EDITOR_OPTS, SHAPE_MASK_OPTIONS } from '../configs/imagePresets'
import { useDebouncedValue, useManagedSrcUrl } from '../hooks/useDebouncedObjectUrl'
import type { CropAspectRatio, EditorFilterOptions, ImageOutputFormat, ImageShapeMask, ImageStudioTargetTab, WatermarkPosition } from '../types/imageStudio'
import { renderEditedImage } from '../utils/canvasProcessor'
import { extractImagePalette } from '../utils/colorPalette'
import { revokeObjectUrl } from '../utils/memoryHelpers'
import { BeforeAfterSlider } from './BeforeAfterSlider'
import { ColorPaletteStrip } from './ColorPaletteStrip'
import { ImageAiUpscaleBar, type AiUpscaleMeta } from './ImageAiUpscaleBar'
import { ImageProcessBar, type ImageProcessState } from './ImageProcessBar'
import { ImageAlignmentControls } from './ImageAlignmentControls'
import { ImageDropzone } from './ImageDropzone'
import { ImageEffectControls } from './ImageEffectControls'
import { UploadToCloudButton } from './UploadToCloudButton'

const { Text } = Typography

export interface ImageEditorPanelProps {
  initialFile?: File
  onSendToTab?: (tab: ImageStudioTargetTab, blob: Blob, name: string) => void
  cloudProviders?: CloudStorageProvider[]
}

export const ImageEditorPanel: React.FC<ImageEditorPanelProps> = ({ initialFile, onSendToTab, cloudProviders = [] }) => {
  const { srcUrl, setFromFile } = useManagedSrcUrl(initialFile)
  const { srcUrl: origCompareUrl, setFromFile: setOrigCompareFile } = useManagedSrcUrl(initialFile)
  const [localFileName, setLocalFileName] = useState('')
  const [opts, setOpts] = useState<EditorFilterOptions>(INITIAL_EDITOR_OPTS)
  const debouncedOpts = useDebouncedValue(opts, 120)
  const [format, setFormat] = useState<ImageOutputFormat>('image/png')
  const [compareMode, setCompareMode] = useState(false)
  const [inspectZoom, setInspectZoom] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [aiMeta, setAiMeta] = useState<AiUpscaleMeta | null>(null)
  const [processState, setProcessState] = useState<ImageProcessState>(IDLE_PROCESS_STATE)
  const [palette, setPalette] = useState<string[]>([])
  const [preview, setPreview] = useState<{ previewUrl: string; blob: Blob; width: number; height: number } | null>(null)

  const fileName = localFileName || initialFile?.name.replace(/\.[^.]+$/, '') || 'edited-image'

  useEffect(() => {
    if (!srcUrl) return
    let active = true
    void extractImagePalette(srcUrl).then((colors) => { if (active) setPalette(colors) })
    return () => { active = false }
  }, [srcUrl])

  useEffect(() => {
    if (!srcUrl) return
    const controller = new AbortController()
    void renderEditedImage(srcUrl, debouncedOpts, format, 92, {
      previewMaxDim: inspectZoom ? undefined : 960,
      signal: controller.signal,
      onProgress: (percent, stage) => { if (!controller.signal.aborted) setProcessState({ active: true, percent, stage }) },
    })
      .then((res) => {
        if (controller.signal.aborted) { revokeObjectUrl(res.previewUrl); return }
        setPreview(res)
        setProcessState({ active: false, percent: 100, stage: '' })
      })
      .catch(() => {
        if (!controller.signal.aborted) { setPreview(null); setProcessState({ active: false, percent: 0, stage: '' }) }
      })
    return () => { controller.abort() }
  }, [srcUrl, debouncedOpts, format, inspectZoom])

  useEffect(() => () => revokeObjectUrl(preview?.previewUrl), [preview])

  const patchOpts = (patch: Partial<EditorFilterOptions>) => setOpts((p) => ({ ...p, ...patch }))
  const ext = format.split('/')[1] || 'png'

  const runFullResExport = async (onReady: (blob: Blob) => void) => {
    if (!srcUrl || exporting) return
    setExporting(true)
    setProcessState({ active: true, percent: 10, stage: 'Exporting full resolution...' })
    try {
      const full = await renderEditedImage(srcUrl, opts, format, 92, {
        onProgress: (percent, stage) => setProcessState({ active: true, percent, stage }),
      })
      revokeObjectUrl(full.previewUrl)
      onReady(full.blob)
    } finally {
      setExporting(false)
      setProcessState({ active: false, percent: 0, stage: '' })
    }
  }

  return (
    <Row gutter={[16, 16]} className="mt-4">
      <Col xs={24} lg={10}>
        <Card title={<Text strong>Crop, Transform &amp; Effects</Text>} extra={<Button size="small" onClick={() => setOpts(INITIAL_EDITOR_OPTS)}>Reset</Button>}>
          <Space direction="vertical" style={{ width: '100%' }} size="small">
            <ImageDropzone onFilesSelected={([file]) => { setLocalFileName(file.name.replace(/\.[^.]+$/, '')); setFromFile(file); setOrigCompareFile(file); setAiMeta(null) }} />
            <Space wrap>
              <Button size="small" icon={<RotateLeftOutlined />} onClick={() => patchOpts({ rotate: (opts.rotate - 90) % 360 })}>-90°</Button>
              <Button size="small" icon={<RotateRightOutlined />} onClick={() => patchOpts({ rotate: (opts.rotate + 90) % 360 })}>+90°</Button>
              <Button size="small" type={opts.flipH ? 'primary' : 'default'} icon={<SwapOutlined />} onClick={() => patchOpts({ flipH: !opts.flipH })}>Flip H</Button>
              <Button size="small" type={opts.flipV ? 'primary' : 'default'} onClick={() => patchOpts({ flipV: !opts.flipV })}>Flip V</Button>
            </Space>
            <Row gutter={8}>
              <Col span={12}><Text strong>Shape Mask:</Text><Select aria-label="Shape Mask" value={opts.shape} onChange={(v: ImageShapeMask) => patchOpts({ shape: v })} style={{ width: '100%', marginTop: 4 }} options={SHAPE_MASK_OPTIONS} /></Col>
              <Col span={12}><Text strong>Crop Ratio:</Text><Select aria-label="Crop Aspect Ratio" value={opts.cropRatio} onChange={(v: CropAspectRatio) => patchOpts({ cropRatio: v })} style={{ width: '100%', marginTop: 4 }} options={CROP_RATIOS} /></Col>
            </Row>
            <ImageAlignmentControls zoom={opts.zoom} offsetX={opts.offsetX} offsetY={opts.offsetY} onChange={patchOpts} />
            <ImageAiUpscaleBar srcUrl={srcUrl} fileName={fileName} disabled={exporting} onProgress={setProcessState} onComplete={(f, meta) => { setLocalFileName(f.name.replace(/\.[^.]+$/, '')); setFromFile(f); setAiMeta(meta); patchOpts({ targetWidth: 0 }); setCompareMode(true) }} />
            <ImageEffectControls opts={opts} onChange={patchOpts} />
            <Input value={opts.watermarkText} onChange={(e) => patchOpts({ watermarkText: e.target.value })} placeholder="Watermark text (e.g. © DevForge)" />
            <Row gutter={8}>
              <Col span={16}><Select size="small" value={opts.watermarkPosition} onChange={(v: WatermarkPosition) => patchOpts({ watermarkPosition: v })} style={{ width: '100%' }} options={['bottom-right', 'bottom-left', 'top-right', 'top-left', 'center'].map((v) => ({ value: v, label: v }))} /></Col>
              <Col span={8}><Input size="small" type="color" value={opts.watermarkColor} onChange={(e) => patchOpts({ watermarkColor: e.target.value })} style={{ padding: 2 }} /></Col>
            </Row>
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={14}>
        <div className="lg:sticky lg:top-20">
        <Card
          title={<Space wrap><Text strong>Live Editor Preview</Text>{preview && <Tag>{preview.width}×{preview.height}</Tag>}{aiMeta && <Tag color="purple">AI {aiMeta.scale}x: {aiMeta.origWidth}×{aiMeta.origHeight} → {aiMeta.width}×{aiMeta.height}</Tag>}</Space>}
          extra={
            <Space size="small" wrap>
              <Space size={4}><Text className="text-xs">1:1 Zoom</Text><Switch size="small" checked={inspectZoom} onChange={setInspectZoom} aria-label="Inspect 1:1 Zoom" /></Space>
              <Space size={4}><Text className="text-xs">Compare</Text><Switch size="small" checked={compareMode} onChange={setCompareMode} aria-label="Compare Before After" /></Space>
              <Select size="small" value={format} onChange={setFormat} options={FORMAT_OPTIONS} />
              {preview && onSendToTab && <Button size="small" loading={exporting} icon={<SendOutlined />} onClick={() => void runFullResExport((blob) => onSendToTab('frame', blob, `${fileName}.${ext}`))}>Frame</Button>}
              {preview && onSendToTab && <Button size="small" loading={exporting} icon={<SendOutlined />} onClick={() => void runFullResExport((blob) => onSendToTab('compress', blob, `${fileName}.${ext}`))}>Compress</Button>}
              <UploadToCloudButton
                providers={cloudProviders}
                disabled={!preview || exporting}
                onGetPayload={async () => {
                  let payload: { blob: Blob; filename: string; width?: number; height?: number } | null = null
                  await runFullResExport((blob) => {
                    payload = { blob, filename: `${fileName}.${ext}`, width: preview?.width, height: preview?.height }
                  })
                  return payload
                }}
              />
              <Button size="small" type="primary" loading={exporting} disabled={!preview} icon={<DownloadOutlined />} onClick={() => void runFullResExport((blob) => downloadBlob(blob, `${fileName}.${ext}`, format))}>Export</Button>
            </Space>
          }
        >
          <ImageProcessBar state={processState} />
          {preview ? (
            compareMode && (origCompareUrl || srcUrl) ? (
              <BeforeAfterSlider beforeUrl={origCompareUrl ?? srcUrl!} afterUrl={preview.previewUrl} beforeLabel="Original" afterLabel={aiMeta ? `AI ${aiMeta.scale}x` : 'Edited'} />
            ) : (
              <div
                className={`${inspectZoom ? 'max-h-[420px] max-w-full overflow-auto block' : 'inline-flex overflow-hidden'} rounded border border-black/10 dark:border-white/10`}
                style={CHECKERBOARD_BG_STYLE}
              >
                <img src={preview.previewUrl} alt="Edited preview" className={inspectZoom ? 'max-w-none block' : 'max-w-full block'} style={inspectZoom ? undefined : { maxHeight: 420 }} />
              </div>
            )
          ) : (
            <div className="py-16 text-center opacity-60">Upload an image on the left to crop, sharpen with Pica, apply effects, or watermark</div>
          )}
          <ColorPaletteStrip colors={palette} />
        </Card>
        </div>
      </Col>
    </Row>
  )
}
