import { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { ThemeContext } from '@/core/context/themeContextDef'
import { themeApi } from '@/core/services/theme/themeApi'
import {
  DEFAULT_GLOBAL_THEME,
  type GlobalThemeSettings,
  type LocalThemePreferences,
  type ThemeEffectKey,
  type ThemeIntensity,
  type WebsiteThemeId,
} from '@/core/types/theme'
import { getStorageItem, setStorageItem } from '@/core/utils/storage'

export const THEME_PREFS_STORAGE_KEY = 'devforge_theme_prefs'

function loadLocalPrefs(): Partial<LocalThemePreferences> {
  const raw = getStorageItem(THEME_PREFS_STORAGE_KEY)
  if (!raw) return {}
  try {
    return JSON.parse(raw) as Partial<LocalThemePreferences>
  } catch {
    return {}
  }
}

export function useThemeEffectsState() {
  const [globalTheme, setGlobalTheme] = useState<GlobalThemeSettings>(DEFAULT_GLOBAL_THEME)
  const [localPrefs, setLocalPrefs] = useState<Partial<LocalThemePreferences>>(loadLocalPrefs)
  const [savingGlobal, setSavingGlobal] = useState(false)

  useEffect(() => {
    let active = true
    void themeApi
      .getCurrent()
      .then((remote) => {
        if (active) setGlobalTheme(remote)
      })
      .catch(() => {
        // Keep default theme when backend is offline
      })
    return () => {
      active = false
    }
  }, [])

  const effective = useMemo(
    () => ({
      activeTheme: localPrefs.previewTheme ?? globalTheme.active_theme,
      enabled: localPrefs.enabled ?? globalTheme.effects_enabled,
      clickBurst: localPrefs.clickBurst ?? globalTheme.click_burst,
      cursorTrail: localPrefs.cursorTrail ?? globalTheme.cursor_trail,
      cardSpotlight: localPrefs.cardSpotlight ?? globalTheme.card_spotlight,
      ambientParticles: localPrefs.ambientParticles ?? globalTheme.ambient_particles,
      intensity: localPrefs.intensity ?? 'medium',
      isPreviewing: Boolean(localPrefs.previewTheme && localPrefs.previewTheme !== globalTheme.active_theme),
    }),
    [globalTheme, localPrefs],
  )

  const updateLocalPrefs = useCallback(
    (updater: (prev: Partial<LocalThemePreferences>) => Partial<LocalThemePreferences>) => {
      setLocalPrefs((prev) => {
        const next = updater(prev)
        setStorageItem(THEME_PREFS_STORAGE_KEY, JSON.stringify(next))
        return next
      })
    },
    [],
  )

  const setEnabled = useCallback(
    (enabled: boolean) => updateLocalPrefs((prev) => ({ ...prev, enabled })),
    [updateLocalPrefs],
  )

  const toggleEffect = useCallback(
    (key: ThemeEffectKey, value: boolean) => updateLocalPrefs((prev) => ({ ...prev, [key]: value })),
    [updateLocalPrefs],
  )

  const setIntensity = useCallback(
    (intensity: ThemeIntensity) => updateLocalPrefs((prev) => ({ ...prev, intensity })),
    [updateLocalPrefs],
  )

  const setPreviewTheme = useCallback(
    (previewTheme: WebsiteThemeId | null) => updateLocalPrefs((prev) => ({ ...prev, previewTheme })),
    [updateLocalPrefs],
  )

  const resetLocalPrefs = useCallback(() => {
    setLocalPrefs({})
    setStorageItem(THEME_PREFS_STORAGE_KEY, '{}')
  }, [])

  const updateGlobalTheme = useCallback(async (next: GlobalThemeSettings): Promise<GlobalThemeSettings> => {
    setSavingGlobal(true)
    try {
      const saved = await themeApi.updateGlobal(next)
      setGlobalTheme(saved)
      updateLocalPrefs((prev) => ({ ...prev, previewTheme: null }))
      return saved
    } finally {
      setSavingGlobal(false)
    }
  }, [updateLocalPrefs])

  return {
    globalTheme,
    effective,
    savingGlobal,
    hasLocalOverride: Object.keys(localPrefs).length > 0,
    setEnabled,
    toggleEffect,
    setIntensity,
    setPreviewTheme,
    resetLocalPrefs,
    updateGlobalTheme,
  }
}

export type ThemeEffectsState = ReturnType<typeof useThemeEffectsState>

export function useThemeEffects(): ThemeEffectsState {
  const { themeEffects } = useContext(ThemeContext)
  if (!themeEffects) {
    throw new Error('useThemeEffects must be used inside ThemeProvider')
  }
  return themeEffects
}
