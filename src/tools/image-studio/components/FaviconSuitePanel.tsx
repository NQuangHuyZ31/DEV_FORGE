import React, { useEffect, useState } from 'react'
import { Button, Card, Col, Input, Row, Slider, Space, Tag, Typography } from 'antd'
import { DownloadOutlined, FileZipOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { downloadBlob } from '@/core/utils/file'
import { FAVICON_SIZES, IDLE_PROCESS_STATE } from '../configs/imagePresets'
import { useDebouncedValue, useManagedSrcUrl } from '../hooks/useDebouncedObjectUrl'
import { FAVICON_HTML_SNIPPET, generateFaviconSuite, type FaviconVariant } from '../utils/icoEncoder'
import { revokeObjectUrl } from '../utils/memoryHelpers'
import { ImageDropzone } from './ImageDropzone'
import { ImageProcessBar, type ImageProcessState } from './ImageProcessBar'

const { Text } = Typography

export interface FaviconSuitePanelProps {
  initialFile?: File
}

export const FaviconSuitePanel: React.FC<FaviconSuitePanelProps> = ({ initialFile }) => {
  const { t } = useTranslation()
  const { srcUrl, setFromFile } = useManagedSrcUrl(initialFile)
  const [bgColor, setBgColor] = useState('transparent')
  const [paddingPct, setPaddingPct] = useState(8)
  const [radiusPct, setRadiusPct] = useState(20)
  const debouncedPadding = useDebouncedValue(paddingPct, 180)
  const debouncedRadius = useDebouncedValue(radiusPct, 180)
  const [variants, setVariants] = useState<FaviconVariant[]>([])
  const [icoBlob, setIcoBlob] = useState<Blob | null>(null)
  const [zipBlob, setZipBlob] = useState<Blob | null>(null)
  const [processState, setProcessState] = useState<ImageProcessState>(IDLE_PROCESS_STATE)

  useEffect(() => {
    if (!srcUrl) return
    let active = true
    void Promise.resolve().then(() => {
      if (active) setProcessState({ active: true, percent: 50, stage: 'Generating Favicon & ICO suite...' })
    })
    void generateFaviconSuite(srcUrl, FAVICON_SIZES, bgColor, debouncedPadding, debouncedRadius).then((res) => {
      if (!active) {
        res.variants.forEach((v) => revokeObjectUrl(v.previewUrl))
        return
      }
      setVariants(res.variants)
      setIcoBlob(res.icoBlob)
      setZipBlob(res.zipBlob)
      setProcessState(IDLE_PROCESS_STATE)
    }).catch(() => { if (active) setProcessState(IDLE_PROCESS_STATE) })
    return () => { active = false }
  }, [srcUrl, bgColor, debouncedPadding, debouncedRadius])

  useEffect(() => () => variants.forEach((v) => revokeObjectUrl(v.previewUrl)), [variants])

  return (
    <Row gutter={[16, 16]} className="mt-4">
      <Col xs={24} lg={10}>
        <Card title={<Text strong>{t('imageStudio.faviconTitle')}</Text>}>
          <Space orientation="vertical" style={{ width: '100%' }} size="middle">
            <ImageDropzone hint={t('imageStudio.faviconHint')} onFilesSelected={([file]) => setFromFile(file)} />
            <div className="flex items-center justify-between gap-2">
              <Text>{t('imageStudio.backgroundLabel')}</Text>
              <Space>
                <Button size="small" onClick={() => setBgColor('transparent')}>{t('imageStudio.transparentBtn')}</Button>
                <Input type="color" aria-label="Favicon Background" value={bgColor === 'transparent' ? '#ffffff' : bgColor} onChange={(e) => setBgColor(e.target.value)} style={{ width: 44, padding: 2 }} />
              </Space>
            </div>
            <div><Text className="text-xs">{t('imageStudio.paddingPct', { val: paddingPct })}</Text><Slider min={0} max={30} value={paddingPct} onChange={setPaddingPct} /></div>
            <div><Text className="text-xs">{t('imageStudio.cornerRadiusPct', { val: radiusPct })}</Text><Slider min={0} max={100} value={radiusPct} onChange={setRadiusPct} /></div>
            <div>
              <div className="flex justify-between items-center mb-1"><Text strong>{t('imageStudio.htmlHeadTags')}</Text><CopyButton text={FAVICON_HTML_SNIPPET} size="small" /></div>
              <Input.TextArea value={FAVICON_HTML_SNIPPET} readOnly rows={4} className="monospace-editor text-xs" />
            </div>
          </Space>
        </Card>
      </Col>

      <Col xs={24} lg={14}>
        <div className="lg:sticky lg:top-20">
        <Card
          title={<Text strong>{t('imageStudio.iconSuiteTitle', { count: variants.length })}</Text>}
          extra={
            <Space>
              <Button size="small" disabled={!icoBlob} icon={<DownloadOutlined />} onClick={() => icoBlob && downloadBlob(icoBlob, 'favicon.ico', 'image/x-icon')}>favicon.ico</Button>
              <Button size="small" type="primary" disabled={!zipBlob} icon={<FileZipOutlined />} onClick={() => zipBlob && downloadBlob(zipBlob, 'favicon-suite.zip', 'application/zip')}>{t('imageStudio.downloadSuiteZip')}</Button>
            </Space>
          }
        >
          <ImageProcessBar state={processState} />
          {variants.length === 0 ? (
            <div className="py-16 text-center opacity-60">{t('imageStudio.faviconEmpty')}</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {variants.map((v) => (
                <div key={v.size} className="flex flex-col items-center gap-2 p-3 rounded border border-black/10 dark:border-white/10">
                  <img src={v.previewUrl} alt={v.filename} style={{ width: Math.min(64, Math.max(24, v.size)), height: Math.min(64, Math.max(24, v.size)) }} />
                  <Tag>{v.size}×{v.size}</Tag>
                  <Button size="small" icon={<DownloadOutlined />} onClick={() => downloadBlob(v.blob, v.filename, 'image/png')}>{v.filename}</Button>
                </div>
              ))}
            </div>
          )}
        </Card>
        </div>
      </Col>
    </Row>
  )
}
