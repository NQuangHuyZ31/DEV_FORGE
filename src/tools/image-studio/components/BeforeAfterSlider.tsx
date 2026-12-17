import React, { useRef, useState } from 'react'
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
  const containerRef = useRef<HTMLDivElement | null>(null)
  const draggingRef = useRef(false)

  const updateSplit = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0) return
    const pct = Math.round(((clientX - rect.left) / rect.width) * 100)
    setSplit(Math.min(100, Math.max(0, pct)))
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        ref={containerRef}
        role="group"
        aria-label="Before and after comparison"
        className="relative w-full h-[340px] select-none overflow-hidden rounded-lg border border-black/10 dark:border-white/10 bg-slate-100/50 dark:bg-slate-900/40 cursor-ew-resize touch-none"
        onPointerDown={(e) => {
          draggingRef.current = true
          updateSplit(e.clientX)
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) updateSplit(e.clientX)
        }}
        onPointerUp={() => {
          draggingRef.current = false
        }}
        onPointerLeave={() => {
          draggingRef.current = false
        }}
      >
        <img
          src={afterUrl}
          alt={afterLabel}
          draggable={false}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
        />
        <div
          className="absolute inset-0 overflow-hidden pointer-events-none"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
        >
          <img
            src={beforeUrl}
            alt={beforeLabel}
            draggable={false}
            className="w-full h-full object-contain pointer-events-none select-none"
          />
        </div>
        <span className="pointer-events-none absolute top-2 left-2 px-2 py-0.5 rounded text-[11px] font-medium bg-black/65 text-white">
          {beforeLabel}
        </span>
        <span className="pointer-events-none absolute top-2 right-2 px-2 py-0.5 rounded text-[11px] font-medium bg-blue-600/85 text-white">
          {afterLabel}
        </span>
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-blue-500 shadow-[0_0_6px_rgba(0,0,0,0.45)] pointer-events-none"
          style={{ left: `${split}%` }}
        >
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center shadow">
            ↔
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Text type="secondary" className="text-xs shrink-0">{beforeLabel}</Text>
        <Slider min={0} max={100} value={split} onChange={setSplit} className="flex-1" tooltip={{ formatter: (v) => `${v}%` }} />
        <Text type="secondary" className="text-xs shrink-0">{afterLabel}</Text>
      </div>
    </div>
  )
}
