// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { DEFAULT_UI_EFFECTS } from '@/core/types/effects'
import { EffectsControl } from '../EffectsControl'
import { InteractiveEffectsOverlay } from '../InteractiveEffectsOverlay'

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
})

describe('EffectsControl & InteractiveEffectsOverlay', () => {
  it('opens effects popover and toggles master, individual effects, and presets', () => {
    const onSetEnabled = vi.fn()
    const onToggleEffect = vi.fn()
    const onApplyPreset = vi.fn()

    render(
      <EffectsControl
        settings={DEFAULT_UI_EFFECTS}
        onSetEnabled={onSetEnabled}
        onToggleEffect={onToggleEffect}
        onApplyPreset={onApplyPreset}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'UI Effects Settings' }))

    expect(screen.getByText('Interactive Effects')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('switch', { name: 'Enable UI Effects' }))
    expect(onSetEnabled).toHaveBeenCalledWith(false, expect.anything())

    fireEvent.click(screen.getByRole('switch', { name: 'Cursor Glow Trail' }))
    expect(onToggleEffect).toHaveBeenCalledWith('cursorTrail', false)

    fireEvent.click(screen.getByRole('button', { name: 'Click Only' }))
    expect(onApplyPreset).toHaveBeenCalledWith('click-only')
  })

  it('toggles body spotlight class according to settings', () => {
    const { rerender } = render(<InteractiveEffectsOverlay settings={DEFAULT_UI_EFFECTS} />)
    expect(document.body.classList.contains('effects-spotlight-on')).toBe(true)

    rerender(
      <InteractiveEffectsOverlay
        settings={{ ...DEFAULT_UI_EFFECTS, enabled: false }}
      />,
    )
    expect(document.body.classList.contains('effects-spotlight-on')).toBe(false)
  })
})
