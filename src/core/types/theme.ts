export type WebsiteThemeId = 'default' | 'winter' | 'summer' | 'tet' | 'christmas' | 'halloween'

export type ThemeEffectKey = 'clickBurst' | 'cursorTrail' | 'cardSpotlight' | 'ambientParticles'

export type ThemeIntensity = 'low' | 'medium' | 'high'

export interface GlobalThemeSettings {
  active_theme: WebsiteThemeId
  effects_enabled: boolean
  click_burst: boolean
  cursor_trail: boolean
  card_spotlight: boolean
  ambient_particles: boolean
}

export interface LocalThemePreferences {
  enabled: boolean
  clickBurst: boolean
  cursorTrail: boolean
  cardSpotlight: boolean
  ambientParticles: boolean
  intensity: ThemeIntensity
  previewTheme: WebsiteThemeId | null
}

export const DEFAULT_GLOBAL_THEME: GlobalThemeSettings = {
  active_theme: 'default',
  effects_enabled: true,
  click_burst: true,
  cursor_trail: true,
  card_spotlight: true,
  ambient_particles: true,
}
