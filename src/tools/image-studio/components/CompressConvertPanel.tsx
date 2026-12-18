import React, { useEffect, useMemo, useState } from 'react'
import { Button, Card, Col, InputNumber, Row, Select, Slider, Space, Switch, Tag, Typography, message } from 'antd'
import { CompressOutlined, DownloadOutlined, FileZipOutlined, SendOutlined } from '@ant-design/icons'
import { downloadBlob } from '@/core/utils/file'
import type { CloudStorageProvider } from '@/tools/integrations/types/integration'
import { FORMAT_OPTIONS, IDLE_PROCESS_STATE, WIDTH_PRESETS } from '../configs/imagePresets'
import type { CompressedResult, ImageOutputFormat, ImageStudioTargetTab } from '../types/imageStudio'
import { compressAndResizeImage, formatBytes, loadImageElement, replaceFileExt } from '../utils/canvasProcessor'
import { extractImagePalette } from '../utils/colorPalette'
import { buildZipFromFiles } from '../utils/icoEncoder'
import { BeforeAfterSlider } from './BeforeAfterSlider'
import { ColorPaletteStrip } from './ColorPaletteStrip'
import { ImageDropzone } from './ImageDropzone'
import { ImageProcessBar, type ImageProcessState } from './ImageProcessBar'
import { UploadToCloudButton } from './UploadToCloudButton'

const { Text } = Typography
type ResultItem = CompressedResult & { origUrl: string; keptOriginal?: boolean }

export interface CompressConvertPanelProps {
  initialFile?: File
  onSendToTab?: (tab: ImageStudioTargetTab, blob: Blob, name: string) => void
  cloudProviders?: CloudStorageProvider[]
}

export const CompressConvertPanel: React.FC<CompressConvertPanelProps> = ({ initialFile, onSendToTab, cloudProviders = [] }) => {
  const [localFiles, setLocalFiles] = useState<File[] | null>(null)
  const [format, setFormat] = useState<ImageOutputFormat>('image/webp')
  const [quality, setQuality] = useState(82)
  const [targetWidth, setTargetWidth] = useState<number>(0)
  const [lockRatio, setLockRatio] = useState(true)
  const [targetHeight, setTargetHeight] = useState<number>(0)
  const [keepSmaller, setKeepSmaller] = useState(true)
  const [palette, setPalette] = useState<string[]>([])
  const [results, setResults] = useState<ResultItem[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [processState, setProcessState] = useState<ImageProcessState>(IDLE_PROCESS_STATE)

  const sourceFiles = useMemo(() => localFiles ?? (initialFile ? [initialFile] : []), [localFiles, initialFile])
  const activeItem = useMemo(() => results.find((r) => r.id === selectedId) ?? results[0], [results, selectedId])

  useEffect(() => {
    if (sourceFiles.length === 0) return
    let active = true
    const timer = window.setTimeout(() => {
      setProcessState({ active: true, percent: 10, stage: `Processing 1/${sourceFiles.length}...` })
      void (async () => {
        try {
          const next: ResultItem[] = []
          for (let i = 0; i < sourceFiles.length; i++) {
            const file = sourceFiles[i]
            if (active) setProcessState({ active: true, percent: Math.max(10, Math.round((i / sourceFiles.length) * 90)), stage: `Processing ${i + 1}/${sourceFiles.length}: ${file.name}` })
            const origUrl = URL.createObjectURL(file)
            const img = await loadImageElement(origUrl)
            const w = targetWidth > 0 ? targetWidth : img.naturalWidth
            const h = lockRatio ? Math.round((img.naturalHeight * w) / Math.max(1, img.naturalWidth)) : (targetHeight > 0 ? targetHeight : img.naturalHeight)
            const out = await compressAndResizeImage(origUrl, { format, quality, width: w, height: h })
            const sameFormat = file.type === format && targetWidth === 0 && (lockRatio || targetHeight === 0)
            const useOrig = keepSmaller && sameFormat && out.blob.size >= file.size
            const finalBlob = useOrig ? file : out.blob
            next.push({
              id: `${file.name}-${file.lastModified}-${i}`, name: useOrig ? file.name : replaceFileExt(file.name, format),
              originalSize: file.size, outputSize: finalBlob.size,
              width: useOrig ? img.naturalWidth : out.width, height: useOrig ? img.naturalHeight : out.height,
              blob: finalBlob, previewUrl: URL.createObjectURL(finalBlob), origUrl, keptOriginal: useOrig,
            })
          }
          if (active) setResults(next)
        } catch (err) {
          if (active) message.error(err instanceof Error ? err.message : 'Failed to process image')
        } finally {
          if (active) setProcessState(IDLE_PROCESS_STATE)
        }
      })()
    }, 180)
    return () => { active = false; window.clearTimeout(timer) }
  }, [sourceFiles, format, quality, targetWidth, targetHeight, lockRatio, keepSmaller])

  useEffect(() => {
    if (!activeItem) return
    let active = true
    void extractImagePalette(activeItem.origUrl).then((c) => active && setPalette(c))
    return () => { active = false }
  }, [activeItem])

  useEffect(() => () => results.forEach((r) => { URL.revokeObjectURL(r.origUrl); URL.revokeObjectURL(r.previewUrl) }), [results])

  const handleDownloadAllZip = async () => {
    const zip = await buildZipFromFiles(results.map((r) => ({ name: r.name, blob: r.blob })))
    downloadBlob(zip, 'devforge-images.zip', 'application/zip')
  }

  return (
    <Row gutter={[16, 16]} className="mt-4">
      <Col xs={24} lg={10}>
        <Card title={<Text strong>Compression &amp; Resize Settings</Text>}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <ImageDropzone multiple onFilesSelected={setLocalFiles} />
            <div><Text strong>Output Format:</Text><Select value={format} onChange={setFormat} style={{ width: '100%', marginTop: 4 }} options={FORMAT_OPTIONS} /></div>
            <div><div className="flex justify-between"><Text strong>Quality</Text><Tag>{quality}%</Tag></div><Slider min={10} max={100} value={quality} onChange={setQuality} disabled={format === 'image/png'} /></div>
            <div>
              <Text strong>Width Preset:</Text>
              <Space wrap size={4} className="mt-1">
                {WIDTH_PRESETS.map((p) => (
                  <Button key={p.label} size="small" type={targetWidth === p.value ? 'primary' : 'default'} onClick={() => setTargetWidth(p.value)}>{p.label}</Button>
                ))}
              </Space>
            </div>
            <Row gutter={8} align="middle">
              <Col span={9}><Text type="secondary" className="text-xs block">Width (px)</Text><InputNumber min={0} max={8000} value={targetWidth} onChange={(v) => setTargetWidth(Number(v) || 0)} style={{ width: '100%' }} /></Col>
              <Col span={9}><Text type="secondary" className="text-xs block">Height (px)</Text><InputNumber min={0} max={8000} disabled={lockRatio} value={targetHeight} onChange={(v) => setTargetHeight(Number(v) || 0)} style={{ width: '100%' }} /></Col>
              <Col span={6}><Text type="secondary" className="text-xs block">Lock Ratio</Text><Switch checked={lockRatio} onChange={setLockRatio} size="small" /></Col>
            </Row>
            <div className="flex items-center justify-between"><Text className="text-xs">Keep smaller original (avoid bloat)</Text><Switch checked={keepSmaller} onChange={setKeepSmaller} size="small" aria-label="Keep smaller original" /></div>
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={14}>
        <div className="lg:sticky lg:top-20">
        <Card
          title={<Text strong>Output ({results.length}) {processState.active ? '— Processing...' : ''}</Text>}
          extra={
            <Space size="small" wrap>
              {activeItem && onSendToTab && <Button size="small" icon={<SendOutlined />} onClick={() => onSendToTab('editor', activeItem.blob, activeItem.name)}>Editor</Button>}
              {activeItem && onSendToTab && <Button size="small" icon={<SendOutlined />} onClick={() => onSendToTab('frame', activeItem.blob, activeItem.name)}>Frame</Button>}
              {results.length > 1 && <Button size="small" type="primary" icon={<FileZipOutlined />} onClick={() => void handleDownloadAllZip()}>Download All (.zip)</Button>}
            </Space>
          }
        >
          <ImageProcessBar state={processState} />
          {!activeItem ? (
            <div className="py-12 text-center opacity-60"><CompressOutlined style={{ fontSize: 32 }} /><div className="mt-2">Drop 1 or multiple images to compress &amp; compare</div></div>
          ) : (
            <Space direction="vertical" style={{ width: '100%' }} size="middle">
              <BeforeAfterSlider beforeUrl={activeItem.origUrl} afterUrl={activeItem.previewUrl} />
              {results.map((r) => {
                const savedPct = Math.round(((r.originalSize - r.outputSize) / Math.max(1, r.originalSize)) * 100)
                const isSelected = activeItem.id === r.id
                return (
                  <div
                    key={r.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedId(r.id)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedId(r.id) } }}
                    className={`flex flex-wrap items-center justify-between gap-2 p-2.5 rounded border cursor-pointer transition-colors ${isSelected ? 'border-blue-500 bg-blue-500/5' : 'border-black/10 dark:border-white/10 hover:border-blue-400/60'}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img src={r.previewUrl} alt={r.name} className="w-12 h-12 rounded object-cover shrink-0 bg-black/5" />
                      <div className="min-w-0"><Text strong className="block truncate">{r.name}</Text><div className="text-xs opacity-75">{r.width}×{r.height} • {formatBytes(r.originalSize)} → {formatBytes(r.outputSize)}</div></div>
                    </div>
                    <Space onClick={(e) => e.stopPropagation()}>
                      {r.keptOriginal ? <Tag color="blue">Kept Original</Tag> : <Tag color={savedPct > 0 ? 'green' : 'default'}>{savedPct > 0 ? `-${savedPct}%` : `+${Math.abs(savedPct)}%`}</Tag>}
                      <UploadToCloudButton
                        providers={cloudProviders}
                        onGetPayload={async () => ({ blob: r.blob, filename: r.name, width: r.width, height: r.height })}
                      />
                      <Button size="small" type="primary" icon={<DownloadOutlined />} onClick={() => downloadBlob(r.blob, r.name, r.blob.type)}>Save</Button>
                    </Space>
                  </div>
                )
              })}
              <ColorPaletteStrip colors={palette} />
            </Space>
          )}
        </Card>
        </div>
      </Col>
    </Row>
  )
}
