// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { UuidTool } from '../UuidTool'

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

function renderAt(path = '/uuid') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <UuidTool />
    </MemoryRouter>,
  )
}

describe('UuidTool', () => {
  it('renders ID Generator view and switches between UUID v7 and NanoID', () => {
    renderAt('/uuid')
    expect(screen.getByText('UUID & Modern ID Suite')).toBeInTheDocument()
    expect(screen.getByText('Generated IDs')).toBeInTheDocument()

    fireEvent.click(screen.getByText('NanoID'))
    expect(screen.getByText('NanoID Length (6 - 64):')).toBeInTheDocument()
  })

  it('renders Validator & Inspector and Namespace v3 / v5 submenu views', () => {
    renderAt('/uuid/inspect')
    expect(screen.getByText('Inspection Result')).toBeInTheDocument()
    expect(screen.getByText('Embedded Timestamp (UTC)')).toBeInTheDocument()
    cleanup()

    renderAt('/uuid/namespace')
    expect(screen.getByText('Deterministic V5 Result')).toBeInTheDocument()
  })
})
