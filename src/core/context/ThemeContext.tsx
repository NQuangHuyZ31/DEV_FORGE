import React, { useState } from 'react'
import { ConfigProvider, theme as antdTheme } from 'antd'
import { getStorageItem, setStorageItem } from '@/core/utils/storage'
import { ThemeContext } from './themeContextDef'

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = getStorageItem('devforge_theme')
    return saved !== null ? saved === 'dark' : true
  })

  const toggleTheme = () => {
    setIsDarkMode((prev) => {
      const next = !prev
      setStorageItem('devforge_theme', next ? 'dark' : 'light')
      return next
    })
  }

  return (
    <ThemeContext.Provider value={{ isDarkMode, toggleTheme }}>
      <ConfigProvider
        theme={{
          algorithm: isDarkMode ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
          token: {
            colorPrimary: '#1677ff',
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
