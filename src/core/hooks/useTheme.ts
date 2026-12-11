import { useContext } from 'react'
import { ThemeContext, type ThemeContextValue } from '@/core/context/themeContextDef'

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext)
}
