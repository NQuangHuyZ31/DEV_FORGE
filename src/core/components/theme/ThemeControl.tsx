import React, { useState } from 'react'
import { Alert, Button, Divider, Popover, Select, Space, Switch, Tag, Tooltip, Typography } from 'antd'
import { SkinOutlined } from '@ant-design/icons'
import type { GlobalThemeSettings, ThemeEffectKey, WebsiteThemeId } from '@/core/types/theme'
import { THEME_PRESETS } from './themePresets'

const { Text } = Typography

export interface ThemeControlProps {
  globalTheme: GlobalThemeSettings
  enabled: boolean
  clickBurst: boolean
  cursorTrail: boolean
  cardSpotlight: boolean
  ambientParticles: boolean
  hasLocalOverride: boolean
  isAdmin: boolean
  savingGlobal: boolean
  compact?: boolean
  onSetEnabled: (enabled: boolean) => void
  onToggleEffect: (key: ThemeEffectKey, value: boolean) => void
  onResetLocal: () => void
  onSaveGlobalTheme: (next: GlobalThemeSettings) => Promise<GlobalThemeSettings>
}

const EFFECT_ITEMS: Array<{ key: ThemeEffectKey; label: string }> = [
  { key: 'clickBurst', label: 'Click Spark & Ripple' },
  { key: 'cursorTrail', label: 'Cursor Glow Trail' },
  { key: 'cardSpotlight', label: 'Card Spotlight Hover' },
  { key: 'ambientParticles', label: 'Seasonal Ambient Particles' },
]

export const ThemeControl: React.FC<ThemeControlProps> = (props) => {
  const [selectedTheme, setSelectedTheme] = useState<WebsiteThemeId>(props.globalTheme.active_theme)
  const [feedback, setFeedback] = useState<string | null>(null)

  const currentPreset = THEME_PRESETS[props.globalTheme.active_theme] ?? THEME_PRESETS.default
  const effectValues: Record<ThemeEffectKey, boolean> = {
    clickBurst: props.clickBurst,
    cursorTrail: props.cursorTrail,
    cardSpotlight: props.cardSpotlight,
    ambientParticles: props.ambientParticles,
  }

  const handleApplyGlobal = async () => {
    setFeedback(null)
    try {
      await props.onSaveGlobalTheme({
        ...props.globalTheme,
        active_theme: selectedTheme,
      })
      setFeedback('Global theme updated for all users.')
    } catch {
      setFeedback('Failed to update global theme.')
    }
  }

  const content = (
    <div style={{ width: 280 }}>
      <div className="flex items-center justify-between gap-2">
        <Text type="secondary" style={{ fontSize: 12 }}>Active Site Theme</Text>
        <Tag color="blue" style={{ marginInlineEnd: 0 }}>{currentPreset.label}</Tag>
      </div>

      <Divider style={{ margin: '10px 0' }} />

      <div className="flex items-center justify-between gap-3">
        <Text strong>Enable Effects</Text>
        <Switch checked={props.enabled} onChange={props.onSetEnabled} aria-label="Enable Effects" />
      </div>

      <Space direction="vertical" style={{ width: '100%', marginTop: 10 }} size="small">
        {EFFECT_ITEMS.map((item) => (
          <div key={item.key} className="flex items-center justify-between gap-2">
            <Text style={{ fontSize: 13 }}>{item.label}</Text>
            <Switch
              size="small"
              disabled={!props.enabled}
              checked={effectValues[item.key]}
              onChange={(checked) => props.onToggleEffect(item.key, checked)}
              aria-label={item.label}
            />
          </div>
        ))}
      </Space>

      {props.hasLocalOverride && (
        <Button size="small" type="link" onClick={props.onResetLocal} style={{ paddingInline: 0, marginTop: 6 }}>
          Reset to Site Default
        </Button>
      )}

      {props.isAdmin && (
        <>
          <Divider style={{ margin: '10px 0' }} />
          <Space direction="vertical" style={{ width: '100%' }} size="small">
            <Text strong style={{ fontSize: 12 }}>Admin: Global Website Theme</Text>
            <Select
              value={selectedTheme}
              onChange={(val) => setSelectedTheme(val)}
              style={{ width: '100%' }}
              aria-label="Global Website Theme"
              options={Object.values(THEME_PRESETS).map((p) => ({
                value: p.id,
                label: `${p.label} (${p.badge})`,
              }))}
            />
            <Button type="primary" size="small" block loading={props.savingGlobal} onClick={handleApplyGlobal}>
              Apply for All Users
            </Button>
            {feedback && <Alert type="info" showIcon message={feedback} />}
          </Space>
        </>
      )}
    </div>
  )

  return (
    <Popover content={content} title="Theme & Effects" trigger="click" placement="bottomRight">
      <Tooltip title={`Theme: ${currentPreset.label}`}>
        <Button type="text" icon={<SkinOutlined style={props.enabled ? { color: '#1677ff' } : undefined} />} aria-label="Theme Settings">
          {!props.compact && 'Theme'}
        </Button>
      </Tooltip>
    </Popover>
  )
}
