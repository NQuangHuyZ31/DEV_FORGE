// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ApiClientTool } from '../ApiClientTool'

beforeAll(() => {
  if (typeof window.ResizeObserver === 'undefined') {
    window.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  }
  if (typeof Range !== 'undefined' && !Range.prototype.getClientRects) {
    Range.prototype.getClientRects = () =>
      ({ length: 0, item: () => null, [Symbol.iterator]: function* () {} }) as unknown as DOMRectList
  }
  if (typeof window.matchMedia !== 'function') {
    window.matchMedia = (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })
  }
})

afterEach(() => {
  cleanup()
})

const renderWithRoute = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <ApiClientTool />
    </MemoryRouter>,
  )

describe('ApiClientTool', () => {
  it('renders Request Workbench with Import cURL and Codegen tab', () => {
    renderWithRoute('/api-client')
    expect(screen.getByText('REST API Client')).toBeInTheDocument()
    expect(screen.getByText('Import cURL')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Codegen'))
    expect(screen.getByText('PHP (Laravel)')).toBeInTheDocument()
  })

  it('renders Collections & Folders view and allows adding a folder', () => {
    renderWithRoute('/api-client/collections')
    expect(screen.getByText(/Folders \(/)).toBeInTheDocument()
    const input = screen.getByPlaceholderText('New folder name...')
    fireEvent.change(input, { target: { value: 'Users API' } })
    fireEvent.click(screen.getByText('Add'))
    expect(screen.getByText('Users API')).toBeInTheDocument()
  })

  it('renders History and Environments submenu views', () => {
    renderWithRoute('/api-client/history')
    expect(screen.getByText(/Request History/)).toBeInTheDocument()

    cleanup()
    renderWithRoute('/api-client/environments')
    expect(screen.getByText(/Environment Variables/)).toBeInTheDocument()
  })

  it('renders Body CodeEditor when switching to Body tab and selecting JSON', () => {
    renderWithRoute('/api-client')
    fireEvent.click(screen.getByRole('tab', { name: 'Body' }))
    fireEvent.click(screen.getByText('JSON (application/json)'))
    expect(screen.getByText('Beautify JSON')).toBeInTheDocument()
  })

  it('renders Tests assertions tab and allows renaming a folder', () => {
    renderWithRoute('/api-client')
    fireEvent.click(screen.getByRole('tab', { name: /Tests/ }))
    expect(screen.getByText('Add Assertion')).toBeInTheDocument()

    cleanup()
    renderWithRoute('/api-client/collections')
    expect(screen.getByRole('button', { name: 'Rename General' })).toBeInTheDocument()
  })
})
