import React from 'react'
import { Button, Input, Select, Space, Typography } from 'antd'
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
  const hasCustom = Object.values(customConfig).some((v) => Boolean(v))

  return (
    <Space direction="vertical" style={{ width: '100%' }} size={6}>
      <div className="flex items-center justify-between">
        <Text strong style={{ fontSize: 12 }}>Custom Animations</Text>
        {hasCustom && (
          <Button size="small" type="link" style={{ paddingInline: 0, height: 'auto' }} onClick={() => onChange({})}>
            Reset Custom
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
        options={CLICK_STYLE_OPTIONS}
      />

      <Select
        size="small"
        disabled={disabled}
        aria-label="Ambient Animation Style"
        value={customConfig.ambientStyle ?? 'auto'}
        onChange={(ambientStyle: AmbientAnimationStyle) => onChange({ ...customConfig, ambientStyle })}
        style={{ width: '100%' }}
        options={AMBIENT_STYLE_OPTIONS}
      />

      <Select
        size="small"
        disabled={disabled}
        aria-label="Cursor Trail Style"
        value={customConfig.trailStyle ?? 'glow'}
        onChange={(trailStyle: CursorTrailStyle) => onChange({ ...customConfig, trailStyle })}
        style={{ width: '100%' }}
        options={TRAIL_STYLE_OPTIONS}
      />

      <Space.Compact size="small" style={{ width: '100%' }}>
        <Input
          disabled={disabled}
          aria-label="Custom Glyphs"
          placeholder="Glyphs e.g. ❄★✿"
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
