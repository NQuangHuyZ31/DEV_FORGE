import { createContext } from 'react'
import type { ThemeEffectsState } from '@/core/hooks/useThemeEffects'

export interface ThemeContextValue {
  isDarkMode: boolean
  toggleTheme: () => void
  themeEffects?: ThemeEffectsState
}

export const ThemeContext = createContext<ThemeContextValue>({
  isDarkMode: true,
  toggleTheme: () => {},
})
