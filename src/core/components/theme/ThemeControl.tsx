import React, { useState } from 'react'
import { Button, Popover, Tooltip } from 'antd'
import { SkinOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type {
  CustomAnimationConfig,
  GlobalThemeSettings,
  ThemeEffectKey,
  ThemeIntensity,
  WebsiteThemeId,
} from '@/core/types/theme'
import { THEME_PRESETS } from '@/core/configs/themePresets'
import { ThemePopoverContent } from './ThemePopoverContent'

export interface ThemeControlProps {
  globalTheme: GlobalThemeSettings
  activeTheme: WebsiteThemeId
  enabled: boolean
  clickBurst: boolean
  clickRipple?: boolean
  cursorTrail: boolean
  cardSpotlight: boolean
  ambientParticles: boolean
  intensity: ThemeIntensity
  customConfig?: CustomAnimationConfig
  isPreviewing: boolean
  hasLocalOverride: boolean
  isAdmin: boolean
  savingGlobal: boolean
  compact?: boolean
  onSetEnabled: (enabled: boolean) => void
  onToggleEffect: (key: ThemeEffectKey, value: boolean) => void
  onSetIntensity: (intensity: ThemeIntensity) => void
  onSetPreviewTheme: (theme: WebsiteThemeId | null) => void
  onSetCustomConfig?: (config: CustomAnimationConfig) => void
  onResetLocal: () => void
  onSaveGlobalTheme: (next: GlobalThemeSettings) => Promise<GlobalThemeSettings>
}

export const ThemeControl: React.FC<ThemeControlProps> = (props) => {
  const { t } = useTranslation()
  const [feedback, setFeedback] = useState<string | null>(null)
  const currentPreset = THEME_PRESETS[props.activeTheme] ?? THEME_PRESETS.default
  const clickRipple = props.clickRipple ?? true
  const customConfig = props.customConfig ?? {}

  const handleApplyGlobal = async () => {
    setFeedback(null)
    try {
      await props.onSaveGlobalTheme({
        active_theme: props.activeTheme,
        effects_enabled: props.enabled,
        click_burst: props.clickBurst,
        click_ripple: clickRipple,
        cursor_trail: props.cursorTrail,
        card_spotlight: props.cardSpotlight,
        ambient_particles: props.ambientParticles,
        custom_config: Object.keys(customConfig).length > 0 ? customConfig : null,
      })
      setFeedback(t('theme.applySuccess'))
    } catch {
      setFeedback(t('theme.applyError'))
    }
  }

  return (
    <Popover
      content={
        <ThemePopoverContent
          {...props}
          clickRipple={clickRipple}
          customConfig={customConfig}
          onSetCustomConfig={props.onSetCustomConfig ?? (() => {})}
          feedback={feedback}
          onApplyGlobal={() => void handleApplyGlobal()}
        />
      }
      title={t('theme.title')}
      trigger="click"
      placement="bottomRight"
    >
      <Tooltip title={`${t('theme.button')}: ${currentPreset.label}`}>
        <Button
          type="text"
          icon={<SkinOutlined style={props.enabled ? { color: currentPreset.primaryColor } : undefined} />}
          aria-label="Theme Settings"
        >
          {!props.compact && t('theme.button')}
        </Button>
      </Tooltip>
    </Popover>
  )
}
