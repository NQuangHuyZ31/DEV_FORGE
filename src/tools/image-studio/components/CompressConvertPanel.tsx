import React, { useEffect, useMemo, useState } from 'react'
import { Button, Card, Col, InputNumber, Row, Select, Slider, Space, Switch, Tag, Typography } from 'antd'
import { CompressOutlined, DownloadOutlined, FileZipOutlined, SendOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { downloadBlob, formatBytes } from '@/core/utils/file'
import type { CloudStorageProvider } from '@/core/types/integration'
import { FORMAT_OPTIONS, WIDTH_PRESETS } from '../configs/imagePresets'
import type { ImageOutputFormat, ImageStudioTargetTab } from '../types/imageStudio'
import { extractImagePalette } from '../utils/colorPalette'
import { buildZipFromFiles } from '../utils/icoEncoder'
import { BeforeAfterSlider } from './BeforeAfterSlider'
import { ColorPaletteStrip } from './ColorPaletteStrip'
import { ImageDropzone } from './ImageDropzone'
import { ImageProcessBar } from './ImageProcessBar'
import { UploadToCloudButton } from './UploadToCloudButton'
import { useCompressBatch } from './useCompressBatch'

const { Text } = Typography

export interface CompressConvertPanelProps {
  initialFile?: File
  onSendToTab?: (tab: ImageStudioTargetTab, blob: Blob, name: string) => void
  cloudProviders?: CloudStorageProvider[]
}

export const CompressConvertPanel: React.FC<CompressConvertPanelProps> = ({
  initialFile,
  onSendToTab,
  cloudProviders = [],
}) => {
  const { t } = useTranslation()
  const [localFiles, setLocalFiles] = useState<File[] | null>(null)
  const [format, setFormat] = useState<ImageOutputFormat>('image/webp')
  const [quality, setQuality] = useState(82)
  const [targetWidth, setTargetWidth] = useState<number>(0)
  const [lockRatio, setLockRatio] = useState(true)
  const [targetHeight, setTargetHeight] = useState<number>(0)
  const [keepSmaller, setKeepSmaller] = useState(true)
  const [palette, setPalette] = useState<string[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const sourceFiles = useMemo(() => localFiles ?? (initialFile ? [initialFile] : []), [localFiles, initialFile])
  const { results, processState } = useCompressBatch({
    sourceFiles, format, quality, targetWidth, targetHeight, lockRatio, keepSmaller,
  })
  const activeItem = useMemo(() => results.find((r) => r.id === selectedId) ?? results[0], [results, selectedId])

  useEffect(() => {
    if (!activeItem) return
    let active = true
    void extractImagePalette(activeItem.origUrl).then((c) => active && setPalette(c))
    return () => { active = false }
  }, [activeItem])

  const handleDownloadAllZip = async () => {
    const zip = await buildZipFromFiles(results.map((r) => ({ name: r.name, blob: r.blob })))
    downloadBlob(zip, 'devforge-images.zip', 'application/zip')
  }

  return (
    <Row gutter={[16, 16]} className="mt-4">
      <Col xs={24} lg={10}>
        <Card title={<Text strong>{t('imageStudio.compressTitle')}</Text>}>
          <Space orientation="vertical" style={{ width: '100%' }} size="middle">
            <ImageDropzone multiple onFilesSelected={setLocalFiles} />
            <div><Text strong>{t('imageStudio.outputFormatLabel')}</Text><Select value={format} onChange={setFormat} style={{ width: '100%', marginTop: 4 }} options={FORMAT_OPTIONS} /></div>
            <div><div className="flex justify-between"><Text strong>{t('imageStudio.qualityLabel')}</Text><Tag>{quality}%</Tag></div><Slider min={10} max={100} value={quality} onChange={setQuality} disabled={format === 'image/png'} /></div>
            <div>
              <Text strong>{t('imageStudio.widthPresetLabel')}</Text>
              <Space wrap size={4} className="mt-1">
                {WIDTH_PRESETS.map((p) => (
                  <Button key={p.label} size="small" type={targetWidth === p.value ? 'primary' : 'default'} onClick={() => setTargetWidth(p.value)}>{p.label}</Button>
                ))}
              </Space>
            </div>
            <Row gutter={8} align="middle">
              <Col span={9}><Text type="secondary" className="text-xs block">{t('imageStudio.widthPx')}</Text><InputNumber min={0} max={8000} value={targetWidth} onChange={(v) => setTargetWidth(Number(v) || 0)} style={{ width: '100%' }} /></Col>
              <Col span={9}><Text type="secondary" className="text-xs block">{t('imageStudio.heightPx')}</Text><InputNumber min={0} max={8000} disabled={lockRatio} value={targetHeight} onChange={(v) => setTargetHeight(Number(v) || 0)} style={{ width: '100%' }} /></Col>
              <Col span={6}><Text type="secondary" className="text-xs block">{t('imageStudio.lockRatio')}</Text><Switch checked={lockRatio} onChange={setLockRatio} size="small" /></Col>
            </Row>
            <div className="flex items-center justify-between"><Text className="text-xs">{t('imageStudio.keepSmaller')}</Text><Switch checked={keepSmaller} onChange={setKeepSmaller} size="small" aria-label="Keep smaller original" /></div>
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={14}>
        <div className="lg:sticky lg:top-20">
          <Card
            title={<Text strong>{t('imageStudio.outputTitle', { count: results.length })}{processState.active ? t('imageStudio.processingSuffix') : ''}</Text>}
            extra={
              <Space size="small" wrap>
                {activeItem && onSendToTab && <Button size="small" icon={<SendOutlined />} onClick={() => onSendToTab('editor', activeItem.blob, activeItem.name)}>{t('imageStudio.cropAndFilters')}</Button>}
                {activeItem && onSendToTab && <Button size="small" icon={<SendOutlined />} onClick={() => onSendToTab('frame', activeItem.blob, activeItem.name)}>{t('imageStudio.sendFrame')}</Button>}
                {results.length > 1 && <Button size="small" type="primary" icon={<FileZipOutlined />} onClick={() => void handleDownloadAllZip()}>{t('imageStudio.downloadAllZip')}</Button>}
              </Space>
            }
          >
            <ImageProcessBar state={processState} />
            {!activeItem ? (
              <div className="py-12 text-center opacity-60"><CompressOutlined style={{ fontSize: 32 }} /><div className="mt-2">{t('imageStudio.compressEmpty')}</div></div>
            ) : (
              <Space orientation="vertical" style={{ width: '100%' }} size="middle">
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
                        {r.keptOriginal ? <Tag color="blue">{t('imageStudio.keptOriginal')}</Tag> : <Tag color={savedPct > 0 ? 'green' : 'default'}>{savedPct > 0 ? `-${savedPct}%` : `+${Math.abs(savedPct)}%`}</Tag>}
                        <UploadToCloudButton providers={cloudProviders} onGetPayload={async () => ({ blob: r.blob, filename: r.name, width: r.width, height: r.height })} />
                        <Button size="small" type="primary" icon={<DownloadOutlined />} onClick={() => downloadBlob(r.blob, r.name, r.blob.type)}>{t('imageStudio.saveBtn')}</Button>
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
