import React, { useEffect, useState } from 'react'
import { Button, Card, Col, InputNumber, Row, Select, Slider, Space, Switch, Tag, Typography, message } from 'antd'
import { CompressOutlined, DownloadOutlined, FileZipOutlined } from '@ant-design/icons'
import { downloadBlob } from '@/core/utils/file'
import { FORMAT_OPTIONS, WIDTH_PRESETS } from '../configs/imagePresets'
import type { CompressedResult, ImageOutputFormat } from '../types/imageStudio'
import { compressAndResizeImage, formatBytes, loadImageElement, replaceFileExt } from '../utils/canvasProcessor'
import { buildZipFromFiles } from '../utils/icoEncoder'
import { BeforeAfterSlider } from './BeforeAfterSlider'
import { ImageDropzone } from './ImageDropzone'

const { Text } = Typography
type ResultItem = CompressedResult & { origUrl: string; keptOriginal?: boolean }

export const CompressConvertPanel: React.FC = () => {
  const [sourceFiles, setSourceFiles] = useState<File[]>([])
  const [format, setFormat] = useState<ImageOutputFormat>('image/webp')
  const [quality, setQuality] = useState(82)
  const [targetWidth, setTargetWidth] = useState<number>(0)
  const [lockRatio, setLockRatio] = useState(true)
  const [targetHeight, setTargetHeight] = useState<number>(0)
  const [keepSmaller, setKeepSmaller] = useState(true)
  const [results, setResults] = useState<ResultItem[]>([])
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    if (sourceFiles.length === 0) return
    let active = true
    const timer = window.setTimeout(() => {
      setProcessing(true)
      void (async () => {
        try {
          const next: ResultItem[] = []
          for (const file of sourceFiles) {
            const origUrl = URL.createObjectURL(file)
            const img = await loadImageElement(origUrl)
            const w = targetWidth > 0 ? targetWidth : img.naturalWidth
            const h = lockRatio ? Math.round((img.naturalHeight * w) / Math.max(1, img.naturalWidth)) : (targetHeight > 0 ? targetHeight : img.naturalHeight)
            const out = await compressAndResizeImage(origUrl, { format, quality, width: w, height: h })
            const sameFormat = file.type === format && targetWidth === 0 && (lockRatio || targetHeight === 0)
            const useOrig = keepSmaller && sameFormat && out.blob.size >= file.size
            const finalBlob = useOrig ? file : out.blob
            next.push({
              id: `${file.name}-${file.lastModified}`,
              name: useOrig ? file.name : replaceFileExt(file.name, format),
              originalSize: file.size,
              outputSize: finalBlob.size,
              width: useOrig ? img.naturalWidth : out.width,
              height: useOrig ? img.naturalHeight : out.height,
              blob: finalBlob,
              previewUrl: URL.createObjectURL(finalBlob),
              origUrl,
              keptOriginal: useOrig,
            })
          }
          if (active) setResults(next)
        } catch (err) {
          if (active) message.error(err instanceof Error ? err.message : 'Failed to process image')
        } finally {
          if (active) setProcessing(false)
        }
      })()
    }, 180)
    return () => { active = false; window.clearTimeout(timer) }
  }, [sourceFiles, format, quality, targetWidth, targetHeight, lockRatio, keepSmaller])

  useEffect(() => () => results.forEach((r) => { URL.revokeObjectURL(r.origUrl); URL.revokeObjectURL(r.previewUrl) }), [results])

  const handleDownloadAllZip = async () => {
    const zip = await buildZipFromFiles(results.map((r) => ({ name: r.name, blob: r.blob })))
    downloadBlob(zip, 'devforge-images.zip', 'application/zip')
  }

  const first = results[0]

  return (
    <Row gutter={[16, 16]} className="mt-4">
      <Col xs={24} lg={10}>
        <Card title={<Text strong>Compression &amp; Resize Settings</Text>}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <ImageDropzone multiple onFilesSelected={setSourceFiles} />
            <div>
              <Text strong>Output Format:</Text>
              <Select value={format} onChange={setFormat} style={{ width: '100%', marginTop: 4 }} options={FORMAT_OPTIONS} />
            </div>
            <div>
              <div className="flex justify-between"><Text strong>Quality</Text><Tag>{quality}%</Tag></div>
              <Slider min={10} max={100} value={quality} onChange={setQuality} disabled={format === 'image/png'} />
            </div>
            <div>
              <Text strong>Width Preset:</Text>
              <Space wrap size={4} className="mt-1">
                {WIDTH_PRESETS.map((p) => (
                  <Button key={p.label} size="small" type={targetWidth === p.value ? 'primary' : 'default'} onClick={() => setTargetWidth(p.value)}>
                    {p.label}
                  </Button>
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
        <Card
          title={<Text strong>Output ({results.length}) {processing ? '— Processing...' : ''}</Text>}
          extra={results.length > 1 && <Button size="small" type="primary" icon={<FileZipOutlined />} onClick={() => void handleDownloadAllZip()}>Download All (.zip)</Button>}
        >
          {!first ? (
            <div className="py-12 text-center opacity-60"><CompressOutlined style={{ fontSize: 32 }} /><div className="mt-2">Drop 1 or multiple images to compress &amp; compare</div></div>
          ) : (
            <Space direction="vertical" style={{ width: '100%' }} size="middle">
              <BeforeAfterSlider beforeUrl={first.origUrl} afterUrl={first.previewUrl} />
              {results.map((r) => {
                const savedPct = Math.round(((r.originalSize - r.outputSize) / Math.max(1, r.originalSize)) * 100)
                return (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded border border-black/10 dark:border-white/10">
                    <div>
                      <Text strong>{r.name}</Text>
                      <div className="text-xs opacity-75">{r.width}×{r.height} • {formatBytes(r.originalSize)} → {formatBytes(r.outputSize)}</div>
                    </div>
                    <Space>
                      {r.keptOriginal ? <Tag color="blue">Kept Original</Tag> : <Tag color={savedPct > 0 ? 'green' : 'default'}>{savedPct > 0 ? `-${savedPct}%` : `+${Math.abs(savedPct)}%`}</Tag>}
                      <Button size="small" type="primary" icon={<DownloadOutlined />} onClick={() => downloadBlob(r.blob, r.name, r.blob.type)}>Save</Button>
                    </Space>
                  </div>
                )
              })}
            </Space>
          )}
        </Card>
      </Col>
    </Row>
  )
}
