import React from 'react'
import { Alert, Button, Divider, Segmented, Select, Space, Switch, Tag, Typography } from 'antd'
import type {
  CustomAnimationConfig,
  GlobalThemeSettings,
  ThemeEffectKey,
  ThemeIntensity,
  WebsiteThemeId,
} from '@/core/types/theme'
import { THEME_PRESETS } from '@/core/configs/themePresets'
import { THEME_EFFECT_ITEMS } from '@/core/configs/themeEffects'
import { ThemeCustomPanel } from './ThemeCustomPanel'

const { Text } = Typography

interface ThemePopoverContentProps {
  globalTheme: GlobalThemeSettings
  activeTheme: WebsiteThemeId
  enabled: boolean
  clickBurst: boolean
  clickRipple: boolean
  cursorTrail: boolean
  cardSpotlight: boolean
  ambientParticles: boolean
  intensity: ThemeIntensity
  customConfig: CustomAnimationConfig
  isPreviewing: boolean
  hasLocalOverride: boolean
  isAdmin: boolean
  savingGlobal: boolean
  feedback: string | null
  onSetEnabled: (enabled: boolean) => void
  onToggleEffect: (key: ThemeEffectKey, value: boolean) => void
  onSetIntensity: (intensity: ThemeIntensity) => void
  onSetPreviewTheme: (theme: WebsiteThemeId | null) => void
  onSetCustomConfig: (config: CustomAnimationConfig) => void
  onResetLocal: () => void
  onApplyGlobal: () => void
}

export const ThemePopoverContent: React.FC<ThemePopoverContentProps> = (props) => {
  const currentPreset = THEME_PRESETS[props.activeTheme] ?? THEME_PRESETS.default
  const effectValues: Record<ThemeEffectKey, boolean> = {
    clickBurst: props.clickBurst,
    clickRipple: props.clickRipple,
    cursorTrail: props.cursorTrail,
    cardSpotlight: props.cardSpotlight,
    ambientParticles: props.ambientParticles,
  }

  return (
    <div style={{ width: 300, maxHeight: '75vh', overflowY: 'auto' }}>
      {props.isAdmin && (
        <>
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
              options={Object.values(THEME_PRESETS).map((p) => ({ value: p.id, label: `${p.label} (${p.badge})` }))}
            />
            {props.isPreviewing && (
              <Button size="small" type="link" onClick={() => props.onSetPreviewTheme(null)} style={{ paddingInline: 0 }}>
                Exit Preview (Back to Site Default)
              </Button>
            )}
          </Space>
          <Divider style={{ margin: '10px 0' }} />
        </>
      )}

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
          options={[{ label: 'Low', value: 'low' }, { label: 'Med', value: 'medium' }, { label: 'High', value: 'high' }]}
        />
      </div>

      <Space direction="vertical" style={{ width: '100%', marginTop: 10 }} size="small">
        {THEME_EFFECT_ITEMS.map((item) => (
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

      <Divider style={{ margin: '10px 0' }} />
      <ThemeCustomPanel
        disabled={!props.enabled}
        customConfig={props.customConfig}
        defaultClickStyle={currentPreset.defaultClickStyle}
        onChange={props.onSetCustomConfig}
      />

      {props.hasLocalOverride && (
        <Button size="small" type="link" onClick={props.onResetLocal} style={{ paddingInline: 0, marginTop: 6 }}>
          Reset to Site Default
        </Button>
      )}

      {props.isAdmin && (
        <>
          <Divider style={{ margin: '10px 0' }} />
          <Space direction="vertical" style={{ width: '100%' }} size="small">
            <Button type="primary" size="small" block loading={props.savingGlobal} onClick={props.onApplyGlobal}>
              Apply for All Users
            </Button>
            {props.feedback && <Alert type="info" showIcon message={props.feedback} />}
          </Space>
        </>
      )}
    </div>
  )
}
