import React from 'react'
import { Progress } from 'antd'

export interface ImageProcessState {
  active: boolean
  percent: number
  stage: string
}

export const ImageProcessBar: React.FC<{ state: ImageProcessState }> = ({ state }) => {
  if (!state.active) return null
  return (
    <div className="mb-3" aria-live="polite">
      <div className="flex justify-between text-xs opacity-75 mb-1">
        <span>{state.stage || 'Processing image...'}</span>
        <span>{state.percent}%</span>
      </div>
      <Progress percent={state.percent} showInfo={false} size="small" status="active" />
    </div>
  )
}
