// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { ThemeProvider } from '../ThemeContext'
import { useTheme } from '@/core/hooks/useTheme'

vi.mock('@/core/services/theme/themeApi', () => ({
  themeApi: {
    getCurrent: vi.fn().mockRejectedValue(new Error('offline')),
    updateGlobal: vi.fn(),
  },
}))

function ThemeHarness() {
  const { isDarkMode, toggleTheme } = useTheme()
  return (
    <button type="button" onClick={toggleTheme}>
      {isDarkMode ? 'dark' : 'light'}
    </button>
  )
}

describe('ThemeProvider', () => {
  afterEach(() => {
    cleanup()
  })

  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark-theme', 'light-theme')
    document.documentElement.style.colorScheme = ''
  })

  it('syncs dark-theme and light-theme onto documentElement for portals and modals', () => {
    localStorage.setItem('devforge_theme', 'light')
    render(
      <ThemeProvider>
        <ThemeHarness />
      </ThemeProvider>,
    )

    expect(document.documentElement.classList.contains('light-theme')).toBe(true)
    expect(document.documentElement.classList.contains('dark-theme')).toBe(false)
    expect(document.documentElement.style.colorScheme).toBe('light')

    fireEvent.click(screen.getByRole('button', { name: 'light' }))

    expect(document.documentElement.classList.contains('dark-theme')).toBe(true)
    expect(document.documentElement.classList.contains('light-theme')).toBe(false)
    expect(document.documentElement.style.colorScheme).toBe('dark')
  })
})
