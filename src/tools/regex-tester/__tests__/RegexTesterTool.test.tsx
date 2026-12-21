// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { createAppStore } from '@/core/store/store'
import { RegexTesterTool } from '../RegexTesterTool'

beforeAll(() => {
  if (typeof window.ResizeObserver === 'undefined') {
    window.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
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
    <Provider store={createAppStore()}>
      <MemoryRouter initialEntries={[path]}>
        <RegexTesterTool />
      </MemoryRouter>
    </Provider>,
  )

describe('RegexTesterTool', () => {
  it('renders Tester & Replace view with Split and Batch Test tabs', () => {
    renderWithRoute('/regex-tester')
    expect(screen.getByText('Regex Tester & Builder')).toBeInTheDocument()
    expect(screen.getByText('Tester & Replace')).toBeInTheDocument()

    fireEvent.click(screen.getByText(/Split \(/))
    expect(screen.getByText(/Split segments/)).toBeInTheDocument()

    fireEvent.click(screen.getByText('Batch Test'))
    expect(screen.getByText('One test case per line:')).toBeInTheDocument()
  })

  it('renders Explain & Codegen view on /regex-tester/explain', () => {
    renderWithRoute('/regex-tester/explain')
    expect(screen.getByText('Token-by-Token Explanation')).toBeInTheDocument()
    expect(screen.getByText('Code Snippet Generator')).toBeInTheDocument()
    expect(screen.getByText('PHP (Laravel)')).toBeInTheDocument()
  })

  it('renders Presets & Builder view on /regex-tester/presets', () => {
    renderWithRoute('/regex-tester/presets')
    expect(screen.getByText('Email Address')).toBeInTheDocument()
    expect(screen.getByText('Vietnamese Phone Number')).toBeInTheDocument()
  })

  it('opens Visual Regex Builder modal and adds a block', () => {
    renderWithRoute('/regex-tester')
    fireEvent.click(screen.getByText('Quick Builder'))
    expect(screen.getByText('Visual Regex Builder')).toBeInTheDocument()
    expect(screen.getByText('Block #1')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Add Block'))
    expect(screen.getByText('Block #2')).toBeInTheDocument()
  })

  it('creates and saves a custom preset from Presets & Builder view', () => {
    renderWithRoute('/regex-tester/presets')
    fireEvent.click(screen.getByText('New Preset'))
    expect(screen.getByText('Save Regex Preset')).toBeInTheDocument()

    fireEvent.change(screen.getByPlaceholderText('e.g. Order Code'), { target: { value: 'Ticket ID' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Preset' }))
    expect(screen.getByText('Ticket ID')).toBeInTheDocument()
  })
})
