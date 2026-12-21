import React, { useRef, useState } from 'react'
import { Button, Space, Tag, Tooltip, Typography, message } from 'antd'
import { StopOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { runAiUpscale, type AiBackend } from '../utils/aiUpscaler'

const { Text } = Typography

export interface AiUpscaleMeta {
  origWidth: number
  origHeight: number
  width: number
  height: number
  scale: 2 | 4
}

export interface ImageAiUpscaleBarProps {
  srcUrl: string | null
  fileName: string
  disabled?: boolean
  onProgress: (state: { active: boolean; percent: number; stage: string }) => void
  onComplete: (file: File, meta: AiUpscaleMeta) => void
}

export const ImageAiUpscaleBar: React.FC<ImageAiUpscaleBarProps> = ({
  srcUrl,
  fileName,
  disabled,
  onProgress,
  onComplete,
}) => {
  const { t } = useTranslation()
  const [running, setRunning] = useState(false)
  const [backend, setBackend] = useState<AiBackend | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const handleRun = async (scale: 2 | 4) => {
    if (!srcUrl || running) return
    const controller = new AbortController()
    abortRef.current = controller
    setRunning(true)
    onProgress({ active: true, percent: 5, stage: t('imageStudio.aiInit') })
    try {
      const res = await runAiUpscale(srcUrl, scale, {
        signal: controller.signal,
        onProgress: (percent, stage) => onProgress({ active: true, percent, stage }),
      })
      setBackend(res.backend)
      const outFile = new File([res.blob], `${fileName}-ai-${scale}x.png`, { type: 'image/png' })
      onComplete(outFile, { origWidth: res.origWidth, origHeight: res.origHeight, width: res.width, height: res.height, scale })
      message.success(
        t('imageStudio.aiReady', {
          scale,
          w: res.width,
          h: res.height,
          backend: res.backend.toUpperCase(),
          capped: res.wasClamped ? t('imageStudio.aiCappedNote') : '',
        }),
      )
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        message.error(err instanceof Error ? err.message : t('imageStudio.aiFailed'))
      }
    } finally {
      abortRef.current = null
      setRunning(false)
      onProgress({ active: false, percent: 0, stage: '' })
    }
  }

  return (
    <div className="p-2 rounded border border-black/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
      <Space size={6} wrap>
        <ThunderboltOutlined style={{ color: '#722ed1' }} />
        <Text strong className="text-xs">AI Super-Resolution</Text>
        <Tooltip title={t('imageStudio.aiTooltip')}>
          <Tag color="purple" className="!m-0 text-[11px]">{t('imageStudio.aiMaxCap')}</Tag>
        </Tooltip>
        {backend && <Tag color="cyan" className="!m-0 text-[11px]">{backend.toUpperCase()}</Tag>}
      </Space>
      <Space size={6}>
        <Button size="small" disabled={!srcUrl || disabled || running} loading={running} onClick={() => void handleRun(2)}>AI x2</Button>
        <Button size="small" type="primary" disabled={!srcUrl || disabled || running} loading={running} onClick={() => void handleRun(4)}>AI x4</Button>
        {running && <Button size="small" danger icon={<StopOutlined />} onClick={() => abortRef.current?.abort()}>{t('common.cancel')}</Button>}
      </Space>
    </div>
  )
}
