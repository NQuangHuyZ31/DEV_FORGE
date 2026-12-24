import React from 'react'
import { Input, InputNumber, Select, Space, Switch, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { AI_TASK_ROLE_OPTIONS } from '../configs/aiConfig'
import type { AiTaskRole } from '../types/ai'

const { Text } = Typography
const { TextArea } = Input

export interface AiConnectionAdvancedFieldsProps {
  temperature: number
  maxTokens: number
  taskRole: AiTaskRole
  systemInstruction: string
  isDefault: boolean
  isFallback: boolean
  isActive: boolean
  onTemperature: (v: number) => void
  onMaxTokens: (v: number) => void
  onTaskRole: (v: AiTaskRole) => void
  onSystemInstruction: (v: string) => void
  onIsDefault: (v: boolean) => void
  onIsFallback: (v: boolean) => void
  onIsActive: (v: boolean) => void
}

export const AiConnectionAdvancedFields: React.FC<AiConnectionAdvancedFieldsProps> = ({
  temperature, maxTokens, taskRole, systemInstruction, isDefault, isFallback, isActive,
  onTemperature, onMaxTokens, onTaskRole, onSystemInstruction, onIsDefault, onIsFallback, onIsActive,
}) => {
  const { t } = useTranslation()

  return (
    <Space orientation="vertical" size="small" className="w-full">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div>
          <Text type="secondary" className="text-xs block mb-1">{t('aiHub.temperatureLabel')}</Text>
          <InputNumber className="w-full" min={0} max={2} step={0.1} value={temperature} onChange={(v) => onTemperature(v ?? 0.3)} />
        </div>
        <div>
          <Text type="secondary" className="text-xs block mb-1">{t('aiHub.maxTokensLabel')}</Text>
          <InputNumber className="w-full" min={128} max={32768} step={256} value={maxTokens} onChange={(v) => onMaxTokens(v ?? 2048)} />
        </div>
        <div>
          <Text type="secondary" className="text-xs block mb-1">{t('aiHub.taskRoleLabel')}</Text>
          <Select
            className="w-full"
            value={taskRole}
            onChange={onTaskRole}
            options={AI_TASK_ROLE_OPTIONS.map((o) => ({ value: o.value, label: t(o.labelKey) }))}
          />
        </div>
      </div>
      <div>
        <Text type="secondary" className="text-xs block mb-1">{t('aiHub.systemInstructionLabel')}</Text>
        <TextArea rows={2} value={systemInstruction} onChange={(e) => onSystemInstruction(e.target.value)} placeholder={t('aiHub.systemInstructionPlaceholder')} maxLength={4000} />
      </div>
      <div className="flex flex-wrap gap-4 pt-1">
        <Space size={6}><Switch size="small" checked={isDefault} onChange={onIsDefault} /><Text className="text-xs">{t('aiHub.setDefaultLabel')}</Text></Space>
        <Space size={6}><Switch size="small" checked={isFallback} onChange={onIsFallback} /><Text className="text-xs">{t('aiHub.setFallbackLabel')}</Text></Space>
        <Space size={6}><Switch size="small" checked={isActive} onChange={onIsActive} /><Text className="text-xs">{t('aiHub.activeLabel')}</Text></Space>
      </div>
    </Space>
  )
}
