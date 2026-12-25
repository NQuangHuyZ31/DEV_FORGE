import React, { useState } from 'react'
import { Button, Card, Col, Input, Row, Segmented, Space, Typography, message } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { downloadBlob } from '@/core/utils/file'
import { canvasToBlobAsync, loadImageElement } from '../utils/canvasProcessor'
import { ImageDropzone } from './ImageDropzone'

const { Text } = Typography

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="24" fill="#1677ff"/>
  <text x="64" y="78" font-size="54" font-family="sans-serif" font-weight="bold" fill="#fff" text-anchor="middle">DF</text>
</svg>`

export const ImageBase64Panel: React.FC = () => {
  const { t } = useTranslation()
  const [dataUri, setDataUri] = useState('')
  const [snippetMode, setSnippetMode] = useState<'uri' | 'img' | 'css'>('uri')
  const [svgCode, setSvgCode] = useState(SAMPLE_SVG)
  const [scale, setScale] = useState(2)

  const handleFile = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => setDataUri(typeof reader.result === 'string' ? reader.result : '')
    reader.readAsDataURL(file)
  }

  const formattedOutput =
    !dataUri ? '' : snippetMode === 'img' ? `<img src="${dataUri}" alt="image" />` : snippetMode === 'css' ? `background-image: url('${dataUri}');` : dataUri

  const handleRasterizeSvg = async (mime: 'image/png' | 'image/webp') => {
    try {
      const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgCode)}`
      const img = await loadImageElement(svgUrl)
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(32, (img.naturalWidth || 128) * scale)
      canvas.height = Math.max(32, (img.naturalHeight || 128) * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const blob = await canvasToBlobAsync(canvas, mime, 95)
      downloadBlob(blob, `devforge-svg-${scale}x.${mime.split('/')[1]}`, mime)
    } catch {
      message.error(t('imageStudio.invalidSvg'))
    }
  }

  return (
    <Row gutter={[16, 16]} className="mt-4">
      <Col xs={24} lg={12}>
        <Card
          title={<Text strong>{t('imageStudio.base64Title')}</Text>}
          extra={formattedOutput && <CopyButton text={formattedOutput} size="small" />}
        >
          <Space orientation="vertical" style={{ width: '100%' }} size="middle">
            <ImageDropzone onFilesSelected={([file]) => handleFile(file)} />
            <Segmented size="small" value={snippetMode} onChange={(v) => setSnippetMode(v as 'uri' | 'img' | 'css')} options={[{ label: 'Data URI', value: 'uri' }, { label: 'HTML <img>', value: 'img' }, { label: 'CSS url()', value: 'css' }]} />
            <Input.TextArea rows={5} value={formattedOutput} onChange={(e) => setDataUri(e.target.value)} placeholder={t('imageStudio.base64Placeholder')} className="monospace-editor text-xs" />
            {dataUri.startsWith('data:image/') && <img src={dataUri} alt="Decoded preview" className="max-h-40 rounded border border-black/10 dark:border-white/10" />}
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={12}>
        <Card
          title={<Text strong>{t('imageStudio.svgRasterTitle')}</Text>}
          extra={
            <Space size="small">
              <Segmented size="small" value={scale} onChange={(v) => setScale(Number(v))} options={[{ label: '1x', value: 1 }, { label: '2x', value: 2 }, { label: '4x', value: 4 }]} />
              <Button size="small" type="primary" icon={<DownloadOutlined />} onClick={() => void handleRasterizeSvg('image/png')}>PNG</Button>
              <Button size="small" icon={<DownloadOutlined />} onClick={() => void handleRasterizeSvg('image/webp')}>WebP</Button>
            </Space>
          }
        >
          <Input.TextArea rows={8} value={svgCode} onChange={(e) => setSvgCode(e.target.value)} className="monospace-editor text-xs" />
        </Card>
      </Col>
    </Row>
  )
}
