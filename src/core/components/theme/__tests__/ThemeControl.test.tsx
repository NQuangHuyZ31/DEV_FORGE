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
  it('allows regular users to change intensity and toggle effects without theme preset selector or admin apply', () => {
    const onSetEnabled = vi.fn()
    const onToggleEffect = vi.fn()
    const onSetIntensity = vi.fn()

    render(
      <ThemeControl
        globalTheme={DEFAULT_GLOBAL_THEME}
        activeTheme="default"
        enabled
        clickBurst
        cursorTrail
        cardSpotlight
        ambientParticles
        intensity="medium"
        isPreviewing={false}
        hasLocalOverride={false}
        isAdmin={false}
        savingGlobal={false}
        onSetEnabled={onSetEnabled}
        onToggleEffect={onToggleEffect}
        onSetIntensity={onSetIntensity}
        onSetPreviewTheme={vi.fn()}
        onResetLocal={vi.fn()}
        onSaveGlobalTheme={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Theme Settings' }))
    expect(screen.queryByRole('combobox', { name: 'Select Theme Preset' })).not.toBeInTheDocument()
    expect(screen.queryByText('Theme Preset')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Apply for All Users' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByText('High'))
    expect(onSetIntensity).toHaveBeenCalledWith('high')

    fireEvent.click(screen.getByRole('switch', { name: 'Enable Effects' }))
    expect(onSetEnabled).toHaveBeenCalledWith(false, expect.anything())

    fireEvent.click(screen.getByRole('switch', { name: 'Seasonal Ambient Particles' }))
    expect(onToggleEffect).toHaveBeenCalledWith('ambientParticles', false)

    fireEvent.click(screen.getByRole('switch', { name: 'Click Ripple Wave' }))
    expect(onToggleEffect).toHaveBeenCalledWith('clickRipple', false)

    fireEvent.click(screen.getByRole('switch', { name: 'Click Confetti & Shapes' }))
    expect(onToggleEffect).toHaveBeenCalledWith('clickBurst', false)
  })

  it('allows admin users to save global website theme and effect defaults', async () => {
    const onSaveGlobalTheme = vi.fn().mockResolvedValue({ ...DEFAULT_GLOBAL_THEME, active_theme: 'winter' })

    render(
      <ThemeControl
        globalTheme={DEFAULT_GLOBAL_THEME}
        activeTheme="winter"
        enabled
        clickBurst
        cursorTrail={false}
        cardSpotlight
        ambientParticles
        intensity="medium"
        isPreviewing
        hasLocalOverride
        isAdmin
        savingGlobal={false}
        onSetEnabled={vi.fn()}
        onToggleEffect={vi.fn()}
        onSetIntensity={vi.fn()}
        onSetPreviewTheme={vi.fn()}
        onResetLocal={vi.fn()}
        onSaveGlobalTheme={onSaveGlobalTheme}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Theme Settings' }))
    expect(screen.getByText('Theme Preset (Preview)')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Apply for All Users' }))
    await waitFor(() => {
      expect(onSaveGlobalTheme).toHaveBeenCalledWith({
        active_theme: 'winter',
        effects_enabled: true,
        click_burst: true,
        click_ripple: true,
        cursor_trail: false,
        card_spotlight: true,
        ambient_particles: true,
        custom_config: null,
      })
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
        intensity="high"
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
        intensity="low"
      />,
    )
    expect(document.body.classList.contains('effects-spotlight-on')).toBe(false)
  })
})
