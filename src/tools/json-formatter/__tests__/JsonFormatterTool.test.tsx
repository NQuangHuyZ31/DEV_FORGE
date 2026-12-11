// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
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

  if (typeof Range !== 'undefined' && !Range.prototype.getClientRects) {
    Range.prototype.getClientRects = () =>
      ({ length: 0, item: () => null, [Symbol.iterator]: function* () {} }) as unknown as DOMRectList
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

function renderAt(path = '/json-formatter') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <JsonFormatterTool />
    </MemoryRouter>,
  )
}

describe('JsonFormatterTool', () => {
  it('renders Format & Tree view by default and switches to Tree inspector', () => {
    renderAt('/json-formatter')

    expect(screen.getByText('JSON Formatter & Suite')).toBeInTheDocument()
    expect(screen.getByText('Format & Tree')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Tree'))
    expect(screen.getByPlaceholderText('Search keys, values, or JSONPath...')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Copy Path/i })).toBeInTheDocument()
  })

  it('imports a .json file and formats its contents', async () => {
    renderAt('/json-formatter')

    const fileInput = screen.getByLabelText('Import file') as HTMLInputElement
    const file = new File(['{"hello":"world"}'], 'sample.json', { type: 'application/json' })
    fireEvent.change(fileInput, { target: { files: [file] } })

    await waitFor(() => {
      expect(screen.getByText('Valid JSON')).toBeInTheDocument()
    })
  })

  it('renders JSONPath Query, Convert & Codegen, Schema Validator, and Diff submenu views', () => {
    renderAt('/json-formatter/query')
    expect(screen.getByPlaceholderText(/Enter JSONPath expression/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Import/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Export/i })).toBeInTheDocument()
    cleanup()

    renderAt('/json-formatter/convert')
    expect(screen.getByText('Generated Output')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Import/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Export/i })).toBeInTheDocument()
    cleanup()

    renderAt('/json-formatter/schema')
    expect(screen.getByText('JSON Payload')).toBeInTheDocument()
    expect(screen.getByText('JSON Schema')).toBeInTheDocument()
    cleanup()

    renderAt('/json-formatter/diff')
    expect(screen.getByText('Original JSON')).toBeInTheDocument()
    expect(screen.getByText('Structural Diff')).toBeInTheDocument()
  })

  it('loads imported .json file into Original JSON on Compare / Diff view', async () => {
    renderAt('/json-formatter/diff')

    const fileInput = screen.getByLabelText('Import file') as HTMLInputElement
    const file = new File(['{"importedKey": 123}'], 'diff-left.json', { type: 'application/json' })
    fireEvent.change(fileInput, { target: { files: [file] } })

    await waitFor(() => {
      expect(screen.getAllByText(/importedKey/).length).toBeGreaterThan(0)
    })
  })

  it('preserves Modified JSON when importing, swapping sides, and importing a second file', async () => {
    renderAt('/json-formatter/diff')

    const fileInput = screen.getByLabelText('Import file') as HTMLInputElement
    const firstFile = new File(['{"firstFile": "alpha"}'], 'first.json', { type: 'application/json' })
    fireEvent.change(fileInput, { target: { files: [firstFile] } })

    await waitFor(() => {
      expect(screen.getAllByText(/firstFile/).length).toBeGreaterThan(0)
    })

    fireEvent.click(screen.getByRole('button', { name: /Swap Sides/i }))

    const secondFile = new File(['{"secondFile": "beta"}'], 'second.json', { type: 'application/json' })
    fireEvent.change(fileInput, { target: { files: [secondFile] } })

    await waitFor(() => {
      expect(screen.getAllByText(/secondFile/).length).toBeGreaterThan(0)
      expect(screen.getAllByText(/firstFile/).length).toBeGreaterThan(0)
    })
  })

  it('clears active submenu content immediately when clicking Clear', async () => {
    renderAt('/json-formatter/diff')

    expect(screen.getAllByText(/DevForge/).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: /Clear/i }))

    await waitFor(() => {
      expect(screen.queryByText(/DevForge/)).not.toBeInTheDocument()
    })
  })
})
