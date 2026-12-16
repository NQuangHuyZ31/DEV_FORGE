import React, { useEffect, useState } from 'react'
import { ConfigProvider, theme as antdTheme } from 'antd'
import enUS from 'antd/locale/en_US'
import viVN from 'antd/locale/vi_VN'
import { useTranslation } from 'react-i18next'
import { THEME_PRESETS } from '@/core/configs/themePresets'
import { useThemeEffectsState } from '@/core/hooks/useThemeEffects'
import { getStorageItem, setStorageItem } from '@/core/utils/storage'
import { ThemeContext } from './themeContextDef'

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = getStorageItem('devforge_theme')
    return saved !== null ? saved === 'dark' : true
  })

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark-theme', isDarkMode)
    root.classList.toggle('light-theme', !isDarkMode)
    root.style.colorScheme = isDarkMode ? 'dark' : 'light'
  }, [isDarkMode])

  const { i18n } = useTranslation()
  const themeEffects = useThemeEffectsState()
  const activePreset = THEME_PRESETS[themeEffects.effective.activeTheme] ?? THEME_PRESETS.default

  const toggleTheme = () => {
    setIsDarkMode((prev) => {
      const next = !prev
      setStorageItem('devforge_theme', next ? 'dark' : 'light')
      return next
    })
  }

  return (
    <ThemeContext.Provider value={{ isDarkMode, toggleTheme, themeEffects }}>
      <ConfigProvider
        locale={i18n.language === 'vi' ? viVN : enUS}
        theme={{
          algorithm: isDarkMode ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
          token: {
            colorPrimary: activePreset.primaryColor,
            borderRadius: 8,
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
            fontFamilyCode: "'JetBrains Mono', Consolas, Monaco, monospace",
            colorBgLayout: isDarkMode ? '#0b0f19' : '#f8fafc',
            colorBgContainer: isDarkMode ? '#111827' : '#ffffff',
            colorBgElevated: isDarkMode ? '#1e293b' : '#ffffff',
            colorBorderSecondary: isDarkMode ? '#1f2937' : '#e2e8f0',
          },
        }}
      >
        <div className={`app-root ${isDarkMode ? 'dark-theme' : 'light-theme'}`}>{children}</div>
      </ConfigProvider>
    </ThemeContext.Provider>
  )
}
