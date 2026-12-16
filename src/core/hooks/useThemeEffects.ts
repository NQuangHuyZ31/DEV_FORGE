import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { ThemeContext } from '@/core/context/themeContextDef'
import { themeApi } from '@/core/services/theme/themeApi'
import {
  DEFAULT_GLOBAL_THEME,
  type CustomAnimationConfig,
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
  const lastSyncRef = useRef(0)

  useEffect(() => {
    let active = true
    const syncRemote = (force = false) => {
      const now = Date.now()
      if (!force && now - lastSyncRef.current < 15000) return
      lastSyncRef.current = now
      void themeApi
        .getCurrent()
        .then((remote) => {
          if (active) setGlobalTheme(remote)
        })
        .catch(() => {
          if (!force) return
          window.setTimeout(() => {
            if (!active) return
            void themeApi.getCurrent().then((r) => active && setGlobalTheme(r)).catch(() => {})
          }, 3000)
        })
    }

    syncRemote(true)
    const onVisible = () => {
      if (document.visibilityState === 'visible') syncRemote(false)
    }
    const onFocus = () => syncRemote(false)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onFocus)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onFocus)
    }
  }, [])

  const effective = useMemo(
    () => ({
      activeTheme: localPrefs.previewTheme ?? globalTheme.active_theme,
      enabled: localPrefs.enabled ?? globalTheme.effects_enabled,
      clickBurst: localPrefs.clickBurst ?? globalTheme.click_burst,
      clickRipple: localPrefs.clickRipple ?? globalTheme.click_ripple ?? true,
      cursorTrail: localPrefs.cursorTrail ?? globalTheme.cursor_trail,
      cardSpotlight: localPrefs.cardSpotlight ?? globalTheme.card_spotlight,
      ambientParticles: localPrefs.ambientParticles ?? globalTheme.ambient_particles,
      intensity: localPrefs.intensity ?? 'medium',
      customConfig: localPrefs.customConfig ?? globalTheme.custom_config ?? {},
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

  const setEnabled = useCallback((enabled: boolean) => updateLocalPrefs((p) => ({ ...p, enabled })), [updateLocalPrefs])
  const toggleEffect = useCallback((key: ThemeEffectKey, val: boolean) => updateLocalPrefs((p) => ({ ...p, [key]: val })), [updateLocalPrefs])
  const setIntensity = useCallback((intensity: ThemeIntensity) => updateLocalPrefs((p) => ({ ...p, intensity })), [updateLocalPrefs])
  const setPreviewTheme = useCallback((previewTheme: WebsiteThemeId | null) => updateLocalPrefs((p) => ({ ...p, previewTheme })), [updateLocalPrefs])
  const setCustomConfig = useCallback((customConfig: CustomAnimationConfig) => updateLocalPrefs((p) => ({ ...p, customConfig })), [updateLocalPrefs])
  const resetLocalPrefs = useCallback(() => { setLocalPrefs({}); setStorageItem(THEME_PREFS_STORAGE_KEY, '{}') }, [])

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
    globalTheme, effective, savingGlobal,
    hasLocalOverride: Object.keys(localPrefs).length > 0,
    setEnabled, toggleEffect, setIntensity, setPreviewTheme, setCustomConfig, resetLocalPrefs, updateGlobalTheme,
  }
}

export type ThemeEffectsState = ReturnType<typeof useThemeEffectsState>

export function useThemeEffects(): ThemeEffectsState {
  const ctx = useContext(ThemeContext)
  if (!ctx?.themeEffects) throw new Error('useThemeEffects must be used within ThemeProvider')
  return ctx.themeEffects
}
