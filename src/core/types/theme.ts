export type WebsiteThemeId =
  | 'default'
  | 'winter'
  | 'summer'
  | 'tet'
  | 'christmas'
  | 'halloween'
  | 'sakura'
  | 'cyberpunk'
  | 'aurora'

export type ThemeEffectKey =
  | 'clickBurst'
  | 'clickRipple'
  | 'cursorTrail'
  | 'cardSpotlight'
  | 'ambientParticles'

export type ThemeIntensity = 'low' | 'medium' | 'high'

export type ClickAnimationStyle = 'themed-shapes' | 'confetti' | 'fireworks' | 'starburst'

export type AmbientAnimationStyle =
  | 'auto'
  | 'snowfall'
  | 'petals'
  | 'fireflies'
  | 'bubbles'
  | 'matrix'
  | 'stars'
  | 'none'

export type CursorTrailStyle = 'glow' | 'ring' | 'sparkle'

export interface CustomAnimationConfig {
  clickStyle?: ClickAnimationStyle
  ambientStyle?: AmbientAnimationStyle
  trailStyle?: CursorTrailStyle
  accentColor?: string | null
  customGlyphs?: string | null
}

export interface GlobalThemeSettings {
  active_theme: WebsiteThemeId
  effects_enabled: boolean
  click_burst: boolean
  click_ripple: boolean
  cursor_trail: boolean
  card_spotlight: boolean
  ambient_particles: boolean
  custom_config?: CustomAnimationConfig | null
}

export interface LocalThemePreferences {
  enabled: boolean
  clickBurst: boolean
  clickRipple: boolean
  cursorTrail: boolean
  cardSpotlight: boolean
  ambientParticles: boolean
  intensity: ThemeIntensity
  previewTheme: WebsiteThemeId | null
  customConfig: CustomAnimationConfig
}

export const DEFAULT_GLOBAL_THEME: GlobalThemeSettings = {
  active_theme: 'default',
  effects_enabled: true,
  click_burst: true,
  click_ripple: true,
  cursor_trail: true,
  card_spotlight: true,
  ambient_particles: true,
  custom_config: null,
}
