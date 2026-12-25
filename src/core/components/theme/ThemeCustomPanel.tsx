import React from 'react'
import { Button, Input, Select, Space, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import {
  AMBIENT_STYLE_OPTIONS,
  CLICK_STYLE_OPTIONS,
  TRAIL_STYLE_OPTIONS,
} from '@/core/configs/themeAnimations'
import type {
  AmbientAnimationStyle,
  ClickAnimationStyle,
  CursorTrailStyle,
  CustomAnimationConfig,
} from '@/core/types/theme'

const { Text } = Typography

export interface ThemeCustomPanelProps {
  disabled: boolean
  customConfig: CustomAnimationConfig
  defaultClickStyle: ClickAnimationStyle
  onChange: (next: CustomAnimationConfig) => void
}

export const ThemeCustomPanel: React.FC<ThemeCustomPanelProps> = ({
  disabled,
  customConfig,
  defaultClickStyle,
  onChange,
}) => {
  const { t } = useTranslation()
  const hasCustom = Object.values(customConfig).some((v) => Boolean(v))

  return (
    <Space orientation="vertical" style={{ width: '100%' }} size={6}>
      <div className="flex items-center justify-between">
        <Text strong style={{ fontSize: 12 }}>{t('theme.custom.title')}</Text>
        {hasCustom && (
          <Button size="small" type="link" style={{ paddingInline: 0, height: 'auto' }} onClick={() => onChange({})}>
            {t('theme.custom.reset')}
          </Button>
        )}
      </div>

      <Select
        size="small"
        disabled={disabled}
        aria-label="Click Burst Style"
        value={customConfig.clickStyle ?? defaultClickStyle}
        onChange={(clickStyle) => onChange({ ...customConfig, clickStyle })}
        style={{ width: '100%' }}
        options={CLICK_STYLE_OPTIONS.map((o) => ({ value: o.value, label: t(`theme.clickStyles.${o.value}`, { defaultValue: o.label }) }))}
      />

      <Select
        size="small"
        disabled={disabled}
        aria-label="Ambient Animation Style"
        value={customConfig.ambientStyle ?? 'auto'}
        onChange={(ambientStyle: AmbientAnimationStyle) => onChange({ ...customConfig, ambientStyle })}
        style={{ width: '100%' }}
        options={AMBIENT_STYLE_OPTIONS.map((o) => ({ value: o.value, label: t(`theme.ambientStyles.${o.value}`, { defaultValue: o.label }) }))}
      />

      <Select
        size="small"
        disabled={disabled}
        aria-label="Cursor Trail Style"
        value={customConfig.trailStyle ?? 'glow'}
        onChange={(trailStyle: CursorTrailStyle) => onChange({ ...customConfig, trailStyle })}
        style={{ width: '100%' }}
        options={TRAIL_STYLE_OPTIONS.map((o) => ({ value: o.value, label: t(`theme.trailStyles.${o.value}`, { defaultValue: o.label }) }))}
      />

      <Space.Compact size="small" style={{ width: '100%' }}>
        <Input
          disabled={disabled}
          aria-label="Custom Glyphs"
          placeholder={t('theme.custom.glyphsPlaceholder')}
          maxLength={12}
          value={customConfig.customGlyphs ?? ''}
          onChange={(e) => onChange({ ...customConfig, customGlyphs: e.target.value || null })}
        />
        <Input
          disabled={disabled}
          type="color"
          aria-label="Custom Accent Color"
          style={{ width: 44, padding: 2 }}
          value={customConfig.accentColor || '#1677ff'}
          onChange={(e) => onChange({ ...customConfig, accentColor: e.target.value })}
        />
      </Space.Compact>
    </Space>
  )
}
