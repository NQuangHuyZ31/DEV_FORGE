// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { DEFAULT_GLOBAL_THEME } from '@/core/types/theme'
import { ThemeControl } from '../ThemeControl'
import { ThemeOverlay } from '../ThemeOverlay'

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    }
  }
})

afterEach(() => {
  cleanup()
  document.body.classList.remove('effects-spotlight-on')
  document.body.style.removeProperty('--spotlight-color')
})

describe('ThemeControl & ThemeOverlay', () => {
  it('allows regular users to toggle personal effects without showing admin controls', () => {
    const onSetEnabled = vi.fn()
    const onToggleEffect = vi.fn()

    render(
      <ThemeControl
        globalTheme={DEFAULT_GLOBAL_THEME}
        enabled
        clickBurst
        cursorTrail
        cardSpotlight
        ambientParticles
        hasLocalOverride={false}
        isAdmin={false}
        savingGlobal={false}
        onSetEnabled={onSetEnabled}
        onToggleEffect={onToggleEffect}
        onResetLocal={vi.fn()}
        onSaveGlobalTheme={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Theme Settings' }))
    expect(screen.getByText('Default Tech')).toBeInTheDocument()
    expect(screen.queryByText('Admin: Global Website Theme')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('switch', { name: 'Enable Effects' }))
    expect(onSetEnabled).toHaveBeenCalledWith(false, expect.anything())

    fireEvent.click(screen.getByRole('switch', { name: 'Seasonal Ambient Particles' }))
    expect(onToggleEffect).toHaveBeenCalledWith('ambientParticles', false)
  })

  it('allows admin users to save global website theme', async () => {
    const onSaveGlobalTheme = vi.fn().mockResolvedValue({ ...DEFAULT_GLOBAL_THEME, active_theme: 'winter' })

    render(
      <ThemeControl
        globalTheme={DEFAULT_GLOBAL_THEME}
        enabled
        clickBurst
        cursorTrail
        cardSpotlight
        ambientParticles
        hasLocalOverride={false}
        isAdmin
        savingGlobal={false}
        onSetEnabled={vi.fn()}
        onToggleEffect={vi.fn()}
        onResetLocal={vi.fn()}
        onSaveGlobalTheme={onSaveGlobalTheme}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Theme Settings' }))
    expect(screen.getByText('Admin: Global Website Theme')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Apply for All Users' }))
    await waitFor(() => {
      expect(onSaveGlobalTheme).toHaveBeenCalledTimes(1)
    })
  })

  it('applies seasonal spotlight and ambient particles in ThemeOverlay', () => {
    const { rerender } = render(
      <ThemeOverlay
        activeTheme="winter"
        enabled
        clickBurst
        cursorTrail
        cardSpotlight
        ambientParticles
      />,
    )
    expect(document.body.classList.contains('effects-spotlight-on')).toBe(true)

    rerender(
      <ThemeOverlay
        activeTheme="winter"
        enabled={false}
        clickBurst
        cursorTrail
        cardSpotlight
        ambientParticles
      />,
    )
    expect(document.body.classList.contains('effects-spotlight-on')).toBe(false)
  })
})
