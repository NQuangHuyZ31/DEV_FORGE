// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { TimestampTool } from '../TimestampTool'

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    }
  }

  if (typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    })
  }
})

afterEach(() => {
  cleanup()
})

function renderAt(path = '/timestamp') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <TimestampTool />
    </MemoryRouter>,
  )
}

describe('TimestampTool', () => {
  it('renders Epoch Converter by default', () => {
    renderAt('/timestamp')
    expect(screen.getByText('Unix Timestamp & Timezone Suite')).toBeInTheDocument()
    expect(screen.getByText('Timestamp ➔ Human Date')).toBeInTheDocument()
  })

  it('renders World Timezones and Date Calculator submenu views', () => {
    renderAt('/timestamp/timezones')
    expect(screen.getByText('World Timezone Matrix')).toBeInTheDocument()
    expect(screen.getByText('Ho Chi Minh City (Vietnam)')).toBeInTheDocument()
    cleanup()

    renderAt('/timestamp/calculator')
    expect(screen.getByText('Date Difference (Duration)')).toBeInTheDocument()
    expect(screen.getByText('Add / Subtract Duration')).toBeInTheDocument()
  })
})
