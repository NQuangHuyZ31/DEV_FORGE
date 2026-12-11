// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { JsonFormatterTool } from '../JsonFormatterTool'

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

describe('JsonFormatterTool', () => {
  it('renders Format & Tree and Compare / Diff tabs', () => {
    render(<JsonFormatterTool />)

    expect(screen.getByText('JSON Formatter & Validator')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Format & Tree/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Compare \/ Diff/i })).toBeInTheDocument()
  })

  it('switches to Tree view and displays JSONPath inspector', () => {
    render(<JsonFormatterTool />)

    fireEvent.click(screen.getByText('Tree'))
    expect(screen.getByPlaceholderText('Search keys, values, or JSONPath...')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Copy Path/i })).toBeInTheDocument()
  })

  it('imports a .json file and formats its contents', async () => {
    render(<JsonFormatterTool />)

    const fileInput = screen.getByLabelText('Import JSON file') as HTMLInputElement
    const file = new File(['{"hello":"world"}'], 'sample.json', { type: 'application/json' })
    fireEvent.change(fileInput, { target: { files: [file] } })

    await waitFor(() => {
      expect(screen.getByText('Valid JSON')).toBeInTheDocument()
    })
  })

  it('switches to Compare / Diff tab and shows structural diff summary', () => {
    render(<JsonFormatterTool />)

    fireEvent.click(screen.getByRole('tab', { name: /Compare \/ Diff/i }))
    expect(screen.getByText('Original JSON')).toBeInTheDocument()
    expect(screen.getByText('Modified JSON')).toBeInTheDocument()
    expect(screen.getByText('Structural Diff')).toBeInTheDocument()
  })
})
