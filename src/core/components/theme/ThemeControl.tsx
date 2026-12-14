import React, { useState } from 'react'
import { Alert, Button, Divider, Popover, Segmented, Select, Space, Switch, Tag, Tooltip, Typography } from 'antd'
import { SkinOutlined } from '@ant-design/icons'
import type { GlobalThemeSettings, ThemeEffectKey, ThemeIntensity, WebsiteThemeId } from '@/core/types/theme'
import { THEME_PRESETS } from './themePresets'

const { Text } = Typography

export interface ThemeControlProps {
  globalTheme: GlobalThemeSettings
  activeTheme: WebsiteThemeId
  enabled: boolean
  clickBurst: boolean
  cursorTrail: boolean
  cardSpotlight: boolean
  ambientParticles: boolean
  intensity: ThemeIntensity
  isPreviewing: boolean
  hasLocalOverride: boolean
  isAdmin: boolean
  savingGlobal: boolean
  compact?: boolean
  onSetEnabled: (enabled: boolean) => void
  onToggleEffect: (key: ThemeEffectKey, value: boolean) => void
  onSetIntensity: (intensity: ThemeIntensity) => void
  onSetPreviewTheme: (theme: WebsiteThemeId | null) => void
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
  const [feedback, setFeedback] = useState<string | null>(null)
  const currentPreset = THEME_PRESETS[props.activeTheme] ?? THEME_PRESETS.default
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
        active_theme: props.activeTheme,
        effects_enabled: props.enabled,
        click_burst: props.clickBurst,
        cursor_trail: props.cursorTrail,
        card_spotlight: props.cardSpotlight,
        ambient_particles: props.ambientParticles,
      })
      setFeedback('Global theme & effects applied for all users.')
    } catch {
      setFeedback('Failed to update global theme.')
    }
  }

  const content = (
    <div style={{ width: 290 }}>
      <Space direction="vertical" style={{ width: '100%' }} size="small">
        <div className="flex items-center justify-between gap-2">
          <Text strong style={{ fontSize: 12 }}>Theme Preset {props.isPreviewing ? '(Preview)' : ''}</Text>
          <Tag color={currentPreset.primaryColor} style={{ marginInlineEnd: 0 }}>{currentPreset.label}</Tag>
        </div>
        <Select
          value={props.activeTheme}
          onChange={(val) => props.onSetPreviewTheme(val === props.globalTheme.active_theme ? null : val)}
          style={{ width: '100%' }}
          aria-label="Select Theme Preset"
          options={Object.values(THEME_PRESETS).map((p) => ({
            value: p.id,
            label: `${p.label} (${p.badge})`,
          }))}
        />
        {props.isPreviewing && (
          <Button size="small" type="link" onClick={() => props.onSetPreviewTheme(null)} style={{ paddingInline: 0 }}>
            Exit Preview (Back to Site Default)
          </Button>
        )}
      </Space>

      <Divider style={{ margin: '10px 0' }} />

      <div className="flex items-center justify-between gap-3">
        <Text strong>Enable Effects</Text>
        <Switch checked={props.enabled} onChange={props.onSetEnabled} aria-label="Enable Effects" />
      </div>

      <div className="flex items-center justify-between gap-2 mt-2">
        <Text style={{ fontSize: 13 }}>Intensity</Text>
        <Segmented
          size="small"
          disabled={!props.enabled}
          value={props.intensity}
          onChange={(v) => props.onSetIntensity(v as ThemeIntensity)}
          options={[
            { label: 'Low', value: 'low' },
            { label: 'Med', value: 'medium' },
            { label: 'High', value: 'high' },
          ]}
        />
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
        <Button type="text" icon={<SkinOutlined style={props.enabled ? { color: currentPreset.primaryColor } : undefined} />} aria-label="Theme Settings">
          {!props.compact && 'Theme'}
        </Button>
      </Tooltip>
    </Popover>
  )
}
