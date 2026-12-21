import React from 'react'
import { Button, Col, Row, Slider, Typography } from 'antd'
import { useTranslation } from 'react-i18next'

const { Text } = Typography

export interface ImageAlignmentControlsProps {
  zoom: number
  offsetX: number
  offsetY: number
  onChange: (patch: { zoom?: number; offsetX?: number; offsetY?: number }) => void
}

export const ImageAlignmentControls: React.FC<ImageAlignmentControlsProps> = ({
  zoom,
  offsetX,
  offsetY,
  onChange,
}) => {
  const { t } = useTranslation()

  return (
    <div className="p-2.5 rounded border border-black/10 dark:border-white/10">
      <div className="flex items-center justify-between mb-1">
        <Text strong className="text-xs">{t('imageStudio.alignTitle')}</Text>
        <Button
          size="small"
          type="link"
          style={{ paddingInline: 0, height: 'auto' }}
          onClick={() => onChange({ zoom: 100, offsetX: 0, offsetY: 0 })}
        >
          {t('imageStudio.resetAlign')}
        </Button>
      </div>
      <Row gutter={8}>
        <Col span={8}>
          <Text type="secondary" className="text-xs">{t('imageStudio.zoomLabel', { val: zoom })}</Text>
          <Slider min={50} max={250} value={zoom} onChange={(v) => onChange({ zoom: v })} />
        </Col>
        <Col span={8}>
          <Text type="secondary" className="text-xs">{t('imageStudio.offsetXLabel', { val: offsetX })}</Text>
          <Slider min={-50} max={50} value={offsetX} onChange={(v) => onChange({ offsetX: v })} />
        </Col>
        <Col span={8}>
          <Text type="secondary" className="text-xs">{t('imageStudio.offsetYLabel', { val: offsetY })}</Text>
          <Slider min={-50} max={50} value={offsetY} onChange={(v) => onChange({ offsetY: v })} />
        </Col>
      </Row>
    </div>
  )
}
