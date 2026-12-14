import { useCallback, useState } from 'react'
import { DEFAULT_UI_EFFECTS, type UiEffectKey, type UiEffectsSettings } from '@/core/types/effects'
import { getStorageItem, setStorageItem } from '@/core/utils/storage'

export const UI_EFFECTS_STORAGE_KEY = 'devforge_ui_effects'

function loadInitialSettings(): UiEffectsSettings {
  const raw = getStorageItem(UI_EFFECTS_STORAGE_KEY)
  if (!raw) return DEFAULT_UI_EFFECTS

  try {
    const parsed = JSON.parse(raw) as Partial<UiEffectsSettings>
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_UI_EFFECTS.enabled,
      clickBurst: typeof parsed.clickBurst === 'boolean' ? parsed.clickBurst : DEFAULT_UI_EFFECTS.clickBurst,
      cursorTrail: typeof parsed.cursorTrail === 'boolean' ? parsed.cursorTrail : DEFAULT_UI_EFFECTS.cursorTrail,
      cardSpotlight:
        typeof parsed.cardSpotlight === 'boolean' ? parsed.cardSpotlight : DEFAULT_UI_EFFECTS.cardSpotlight,
    }
  } catch {
    return DEFAULT_UI_EFFECTS
  }
}

export function useUiEffects() {
  const [settings, setSettings] = useState<UiEffectsSettings>(loadInitialSettings)

  const updateSettings = useCallback((updater: (prev: UiEffectsSettings) => UiEffectsSettings) => {
    setSettings((prev) => {
      const next = updater(prev)
      setStorageItem(UI_EFFECTS_STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  const setEnabled = useCallback(
    (enabled: boolean) => updateSettings((prev) => ({ ...prev, enabled })),
    [updateSettings],
  )

  const toggleEffect = useCallback(
    (key: UiEffectKey, value: boolean) => updateSettings((prev) => ({ ...prev, [key]: value })),
    [updateSettings],
  )

  const applyPreset = useCallback(
    (preset: 'all' | 'click-only') => {
      updateSettings(() =>
        preset === 'all'
          ? { enabled: true, clickBurst: true, cursorTrail: true, cardSpotlight: true }
          : { enabled: true, clickBurst: true, cursorTrail: false, cardSpotlight: false },
      )
    },
    [updateSettings],
  )

  return {
    settings,
    setEnabled,
    toggleEffect,
    applyPreset,
  }
}
