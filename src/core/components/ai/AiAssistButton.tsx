import React, { useState } from 'react'
import { Alert, Button, Drawer, Input, Space, Tag, Typography } from 'antd'
import { CheckOutlined, RobotOutlined, SendOutlined, StopOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { useAiAssist } from '@/core/hooks/useAiAssist'
import type { AiTaskRole } from '@/core/types/ai'

const { Text } = Typography
const { TextArea } = Input

export interface AiAssistPreset {
  key: string
  label: string
  prompt: string
}

export interface AiAssistButtonProps {
  title: string
  systemPrompt: string
  taskRole?: AiTaskRole
  presets: AiAssistPreset[]
  buildContextPrompt: (userInstruction: string) => string
  onApply?: (result: string) => void
  applyLabel?: string
  transformApply?: (raw: string) => string
  buttonSize?: 'small' | 'middle'
}

export const AiAssistButton: React.FC<AiAssistButtonProps> = ({
  title,
  systemPrompt,
  taskRole = 'general',
  presets,
  buildContextPrompt,
  onApply,
  applyLabel,
  transformApply,
  buttonSize = 'small',
}) => {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [instruction, setInstruction] = useState('')
  const assist = useAiAssist({ systemPrompt, taskRole, errorFallback: t('aiAssist.errorFallback') })

  const handleRun = (text?: string) => {
    const target = (text ?? instruction).trim()
    if (!target) return
    if (text) setInstruction(text)
    void assist.run(buildContextPrompt(target))
  }

  const handleApply = () => {
    if (!onApply || !assist.output.trim()) return
    onApply(transformApply ? transformApply(assist.output) : assist.output.trim())
    setOpen(false)
  }

  return (
    <>
      <Button size={buttonSize} icon={<RobotOutlined />} onClick={() => setOpen(true)}>
        {t('aiAssist.button')}
      </Button>

      <Drawer
        title={<Space size={8}><RobotOutlined /><span>{title}</span></Space>}
        open={open}
        onClose={() => setOpen(false)}
        width={480}
        destroyOnHidden={false}
      >
        <Space orientation="vertical" size="middle" className="w-full">
          {presets.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {presets.map((p) => (
                <Tag key={p.key} color="blue" className="cursor-pointer select-none !m-0" onClick={() => handleRun(p.prompt)}>
                  {p.label}
                </Tag>
              ))}
            </div>
          )}

          <TextArea
            rows={3}
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder={t('aiAssist.placeholder')}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault()
                handleRun()
              }
            }}
          />

          <div className="flex items-center justify-between gap-2">
            <Text type="secondary" className="text-xs">{t('aiAssist.hint')}</Text>
            {assist.loading ? (
              <Button size="small" danger icon={<StopOutlined />} onClick={assist.stop}>{t('aiAssist.stop')}</Button>
            ) : (
              <Button size="small" type="primary" icon={<SendOutlined />} disabled={!instruction.trim()} onClick={() => handleRun()}>
                {t('aiAssist.send')}
              </Button>
            )}
          </div>

          {assist.error && <Alert type="error" showIcon title={assist.error} />}

          {(assist.output || assist.loading) && (
            <div className="rounded border border-black/15 dark:border-white/15 p-3 bg-black/[0.02] dark:bg-white/[0.03] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Text type="secondary" className="text-xs">
                  {assist.meta.model ? `${assist.meta.model} · ${assist.meta.latencyMs ?? 0}ms` : t('aiAssist.generating')}
                </Text>
                <Space size={6}>
                  <CopyButton text={assist.output} size="small" />
                  {onApply && (
                    <Button size="small" type="primary" icon={<CheckOutlined />} disabled={assist.loading || !assist.output.trim()} onClick={handleApply}>
                      {applyLabel ?? t('aiAssist.apply')}
                    </Button>
                  )}
                </Space>
              </div>
              <pre className="whitespace-pre-wrap break-words text-xs font-mono m-0 max-h-[340px] overflow-auto">
                {assist.output || '...'}
              </pre>
            </div>
          )}
        </Space>
      </Drawer>
    </>
  )
}
