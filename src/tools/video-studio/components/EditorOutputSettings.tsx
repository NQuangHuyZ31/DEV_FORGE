import React from 'react'
import { Col, Collapse, Row, Select, Space, Switch, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { BITRATE_OPTIONS, RESOLUTION_OPTIONS, SPEED_OPTIONS } from '../configs/videoPresets'
import { ClipRangeControls } from './ClipRangeControls'

const { Text } = Typography

export interface EditorOutputSettingsProps {
  range: [number, number]
  maxDuration: number
  videoRef: React.RefObject<HTMLVideoElement | null>
  onRangeChange: (next: [number, number]) => void
  resolution: string
  onResolutionChange: (v: string) => void
  bitrate: number
  onBitrateChange: (v: number) => void
  speed: number
  onSpeedChange: (v: number) => void
  mute: boolean
  onMuteChange: (v: boolean) => void
}

export const EditorOutputSettings: React.FC<EditorOutputSettingsProps> = ({
  range, maxDuration, videoRef, onRangeChange,
  resolution, onResolutionChange, bitrate, onBitrateChange,
  speed, onSpeedChange, mute, onMuteChange,
}) => {
  const { t } = useTranslation()
  return (
    <Collapse
      size="small"
      items={[{
        key: 'output',
        label: t('videoStudio.trimAndOutput'),
        children: (
          <Space orientation="vertical" size="small" className="w-full">
            <ClipRangeControls range={range} maxDuration={maxDuration} videoRef={videoRef} onChange={onRangeChange} />
            <Row gutter={[10, 8]}>
              <Col span={12}><Text className="text-xs block mb-1">{t('videoStudio.resolution')}</Text><Select size="small" value={resolution} onChange={onResolutionChange} style={{ width: '100%' }} options={RESOLUTION_OPTIONS.map((o) => ({ value: o.value, label: t(o.labelKey) }))} /></Col>
              <Col span={12}><Text className="text-xs block mb-1">{t('videoStudio.quality')}</Text><Select size="small" value={bitrate} onChange={onBitrateChange} style={{ width: '100%' }} options={BITRATE_OPTIONS.map((o) => ({ value: o.value, label: t(o.labelKey) }))} /></Col>
              <Col span={12}><Text className="text-xs block mb-1">{t('videoStudio.speed')}</Text><Select size="small" value={speed} onChange={onSpeedChange} style={{ width: '100%' }} options={SPEED_OPTIONS} /></Col>
              <Col span={12} className="flex items-end pb-1"><Space size="small"><Switch size="small" checked={mute} onChange={onMuteChange} /><Text className="text-xs">{t('videoStudio.muteAudio')}</Text></Space></Col>
            </Row>
          </Space>
        ),
      }]}
    />
  )
}
