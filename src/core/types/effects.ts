export type UiEffectKey = 'clickBurst' | 'cursorTrail' | 'cardSpotlight'

export interface UiEffectsSettings {
  enabled: boolean
  clickBurst: boolean
  cursorTrail: boolean
  cardSpotlight: boolean
}

export const DEFAULT_UI_EFFECTS: UiEffectsSettings = {
  enabled: true,
  clickBurst: true,
  cursorTrail: true,
  cardSpotlight: true,
}
