import React, { useState } from 'react'
import { Slider, Typography } from 'antd'

const { Text } = Typography

export interface BeforeAfterSliderProps {
  beforeUrl: string
  afterUrl: string
  beforeLabel?: string
  afterLabel?: string
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeUrl,
  afterUrl,
  beforeLabel = 'Original',
  afterLabel = 'Compressed',
}) => {
  const [split, setSplit] = useState(50)

  return (
    <div className="flex flex-col gap-2">
      <div className="relative w-full overflow-hidden rounded-lg border border-black/10 dark:border-white/10" style={{ maxHeight: 340 }}>
        <img src={afterUrl} alt={afterLabel} className="w-full h-auto block object-contain" style={{ maxHeight: 340 }} />
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
        >
          <img src={beforeUrl} alt={beforeLabel} className="w-full h-auto block object-contain" style={{ maxHeight: 340 }} />
        </div>
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-blue-500 pointer-events-none"
          style={{ left: `${split}%` }}
        />
      </div>
      <div className="flex items-center gap-3">
        <Text type="secondary" className="text-xs shrink-0">{beforeLabel}</Text>
        <Slider min={0} max={100} value={split} onChange={setSplit} className="flex-1" tooltip={{ formatter: (v) => `${v}%` }} />
        <Text type="secondary" className="text-xs shrink-0">{afterLabel}</Text>
      </div>
    </div>
  )
}
