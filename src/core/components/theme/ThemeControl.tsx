import React, { useState } from 'react'
import { Button, Popover, Tooltip } from 'antd'
import { SkinOutlined } from '@ant-design/icons'
import type { GlobalThemeSettings, ThemeEffectKey, ThemeIntensity, WebsiteThemeId } from '@/core/types/theme'
import { THEME_PRESETS } from '@/core/configs/themePresets'
import { ThemePopoverContent } from './ThemePopoverContent'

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

export const ThemeControl: React.FC<ThemeControlProps> = (props) => {
  const [feedback, setFeedback] = useState<string | null>(null)
  const currentPreset = THEME_PRESETS[props.activeTheme] ?? THEME_PRESETS.default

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

  return (
    <Popover
      content={<ThemePopoverContent {...props} feedback={feedback} onApplyGlobal={() => void handleApplyGlobal()} />}
      title="Theme & Effects"
      trigger="click"
      placement="bottomRight"
    >
      <Tooltip title={`Theme: ${currentPreset.label}`}>
        <Button
          type="text"
          icon={<SkinOutlined style={props.enabled ? { color: currentPreset.primaryColor } : undefined} />}
          aria-label="Theme Settings"
        >
          {!props.compact && 'Theme'}
        </Button>
      </Tooltip>
    </Popover>
  )
}
