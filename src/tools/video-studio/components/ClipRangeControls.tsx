import React from 'react'
import { Button, InputNumber, Slider, Space, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { formatDuration } from '../utils/videoFormat'

const { Text } = Typography

export interface ClipRangeControlsProps {
  range: [number, number]
  maxDuration: number
  videoRef?: React.RefObject<HTMLVideoElement | null>
  onChange: (next: [number, number]) => void
}

export const ClipRangeControls: React.FC<ClipRangeControlsProps> = ({
  range,
  maxDuration,
  videoRef,
  onChange,
}) => {
  const { t } = useTranslation()
  const safeMax = Math.max(0.5, maxDuration)
  const setStart = (v: number) => {
    const next = Math.max(0, Math.min(Number(v.toFixed(1)), range[1] - 0.2))
    if (videoRef?.current) videoRef.current.currentTime = next
    onChange([next, range[1]])
  }
  const setEnd = (v: number) => {
    const next = Math.min(safeMax, Math.max(Number(v.toFixed(1)), range[0] + 0.2))
    if (videoRef?.current) videoRef.current.currentTime = next
    onChange([range[0], next])
  }

  return (
    <div className="w-full">
      <div className="flex justify-between text-xs mb-1">
        <Text>{t('videoStudio.trimRange')}</Text>
        <Text strong>{formatDuration(range[0])} → {formatDuration(range[1])}</Text>
      </div>
      <Slider
        range
        min={0}
        max={safeMax}
        step={0.1}
        value={range}
        onChange={(val) => {
          const next = val as [number, number]
          if (videoRef?.current) {
            videoRef.current.currentTime = next[0] !== range[0] ? next[0] : next[1]
          }
          onChange(next)
        }}
      />
      <Space wrap size="small" className="mt-1">
        <Button size="small" onClick={() => videoRef?.current && setStart(videoRef.current.currentTime)}>
          {t('videoStudio.gifSetStart')}
        </Button>
        <Button size="small" onClick={() => videoRef?.current && setEnd(videoRef.current.currentTime)}>
          {t('videoStudio.gifSetEnd')}
        </Button>
        <InputNumber size="small" min={0} max={safeMax} step={0.1} value={range[0]} onChange={(v) => v !== null && setStart(v)} style={{ width: 76 }} />
        <Text type="secondary">→</Text>
        <InputNumber size="small" min={0} max={safeMax} step={0.1} value={range[1]} onChange={(v) => v !== null && setEnd(v)} style={{ width: 76 }} />
      </Space>
    </div>
  )
}
