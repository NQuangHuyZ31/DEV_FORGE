import React, { useEffect, useState } from 'react'
import { Button, Card, Col, Row, Select, Space, Switch, Tag, Typography } from 'antd'
import { DownloadOutlined, SendOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { downloadBlob } from '@/core/utils/file'
import type { CloudStorageProvider } from '@/core/types/integration'
import { CHECKERBOARD_BG_STYLE, FORMAT_OPTIONS, IDLE_PROCESS_STATE, INITIAL_EDITOR_OPTS } from '../configs/imagePresets'
import { useDebouncedValue, useManagedSrcUrl } from '../hooks/useDebouncedObjectUrl'
import type { EditorFilterOptions, ImageOutputFormat, ImageStudioTargetTab } from '../types/imageStudio'
import { renderEditedImage } from '../utils/canvasProcessor'
import { extractImagePalette } from '../utils/colorPalette'
import { revokeObjectUrl } from '../utils/memoryHelpers'
import { BeforeAfterSlider } from './BeforeAfterSlider'
import { ColorPaletteStrip } from './ColorPaletteStrip'
import type { AiUpscaleMeta } from './ImageAiUpscaleBar'
import { ImageEditorControls } from './ImageEditorControls'
import { ImageProcessBar, type ImageProcessState } from './ImageProcessBar'
import { UploadToCloudButton } from './UploadToCloudButton'

const { Text } = Typography

export interface ImageEditorPanelProps {
  initialFile?: File
  onSendToTab?: (tab: ImageStudioTargetTab, blob: Blob, name: string) => void
  cloudProviders?: CloudStorageProvider[]
}

export const ImageEditorPanel: React.FC<ImageEditorPanelProps> = ({ initialFile, onSendToTab, cloudProviders = [] }) => {
  const { t } = useTranslation()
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
        <ImageEditorControls
          opts={opts}
          srcUrl={srcUrl}
          fileName={fileName}
          exporting={exporting}
          onPatch={patchOpts}
          onReset={() => setOpts(INITIAL_EDITOR_OPTS)}
          onFileSelect={(file) => { setLocalFileName(file.name.replace(/\.[^.]+$/, '')); setFromFile(file); setOrigCompareFile(file); setAiMeta(null) }}
          onUpscaleComplete={(f, meta) => { setLocalFileName(f.name.replace(/\.[^.]+$/, '')); setFromFile(f); setAiMeta(meta); setCompareMode(true) }}
          onProgress={setProcessState}
        />
      </Col>

      <Col xs={24} lg={14}>
        <div className="lg:sticky lg:top-20">
          <Card
            title={<Space wrap><Text strong>{t('imageStudio.livePreviewTitle')}</Text>{preview && <Tag>{preview.width}×{preview.height}</Tag>}{aiMeta && <Tag color="purple">AI {aiMeta.scale}x: {aiMeta.origWidth}×{aiMeta.origHeight} → {aiMeta.width}×{aiMeta.height}</Tag>}</Space>}
            extra={
              <Space size="small" wrap>
                <Space size={4}><Text className="text-xs">{t('imageStudio.inspectZoom')}</Text><Switch size="small" checked={inspectZoom} onChange={setInspectZoom} aria-label="Inspect 1:1 Zoom" /></Space>
                <Space size={4}><Text className="text-xs">{t('imageStudio.compareSwitch')}</Text><Switch size="small" checked={compareMode} onChange={setCompareMode} aria-label="Compare Before After" /></Space>
                <Select size="small" value={format} onChange={setFormat} options={FORMAT_OPTIONS} />
                {preview && onSendToTab && <Button size="small" loading={exporting} icon={<SendOutlined />} onClick={() => void runFullResExport((blob) => onSendToTab('frame', blob, `${fileName}.${ext}`))}>{t('imageStudio.sendFrame')}</Button>}
                {preview && onSendToTab && <Button size="small" loading={exporting} icon={<SendOutlined />} onClick={() => void runFullResExport((blob) => onSendToTab('compress', blob, `${fileName}.${ext}`))}>{t('imageStudio.sendCompress')}</Button>}
                <UploadToCloudButton
                  providers={cloudProviders}
                  disabled={!preview || exporting}
                  onGetPayload={async () => {
                    let payload: { blob: Blob; filename: string; width?: number; height?: number } | null = null
                    await runFullResExport((blob) => { payload = { blob, filename: `${fileName}.${ext}`, width: preview?.width, height: preview?.height } })
                    return payload
                  }}
                />
                <Button size="small" type="primary" loading={exporting} disabled={!preview} icon={<DownloadOutlined />} onClick={() => void runFullResExport((blob) => downloadBlob(blob, `${fileName}.${ext}`, format))}>{t('imageStudio.exportBtn')}</Button>
              </Space>
            }
          >
            <ImageProcessBar state={processState} />
            {preview ? (
              compareMode && (origCompareUrl || srcUrl) ? (
                <BeforeAfterSlider beforeUrl={origCompareUrl ?? srcUrl!} afterUrl={preview.previewUrl} beforeLabel={t('imageStudio.labelOriginal')} afterLabel={aiMeta ? `AI ${aiMeta.scale}x` : t('imageStudio.labelEdited')} />
              ) : (
                <div className={`${inspectZoom ? 'max-h-[420px] max-w-full overflow-auto block' : 'inline-flex overflow-hidden'} rounded border border-black/10 dark:border-white/10`} style={CHECKERBOARD_BG_STYLE}>
                  <img src={preview.previewUrl} alt="Edited preview" className={inspectZoom ? 'max-w-none block' : 'max-w-full block'} style={inspectZoom ? undefined : { maxHeight: 420 }} />
                </div>
              )
            ) : (
              <div className="py-16 text-center opacity-60">{t('imageStudio.editorEmpty')}</div>
            )}
            <ColorPaletteStrip colors={palette} />
          </Card>
        </div>
      </Col>
    </Row>
  )
}
