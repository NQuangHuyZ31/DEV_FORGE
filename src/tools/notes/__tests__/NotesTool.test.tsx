// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { createAppStore } from '@/core/store/store'
import { NotesTool } from '../NotesTool'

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

describe('NotesTool', () => {
  it('renders Notes workspace, creates a folder, and saves a new note', () => {
    render(
      <Provider store={createAppStore()}>
        <MemoryRouter initialEntries={['/notes']}>
          <NotesTool />
        </MemoryRouter>
      </Provider>,
    )

    expect(screen.getByText('Developer Notes & Folders')).toBeInTheDocument()

    fireEvent.change(screen.getByPlaceholderText('New folder...'), { target: { value: 'Snippets' } })
    fireEvent.click(screen.getByText('Add'))
    expect(screen.getAllByText('Snippets').length).toBeGreaterThan(0)

    fireEvent.click(screen.getByText('New Note'))
    fireEvent.change(screen.getByPlaceholderText('Note title...'), { target: { value: 'Postgres Commands' } })
    fireEvent.click(screen.getByText('Save Note'))
    expect(screen.getByText('Postgres Commands')).toBeInTheDocument()
  })

  it('toggles focus mode and duplicates an existing note', () => {
    render(
      <Provider store={createAppStore()}>
        <MemoryRouter initialEntries={['/notes']}>
          <NotesTool />
        </MemoryRouter>
      </Provider>,
    )

    fireEvent.click(screen.getByText('New Note'))
    fireEvent.change(screen.getByPlaceholderText('Note title...'), { target: { value: 'Sprint Plan' } })
    fireEvent.click(screen.getByText('Save Note'))
    expect(screen.getByText('Sprint Plan')).toBeInTheDocument()

    // Toggle focus mode hides sidebar
    fireEvent.click(screen.getByRole('button', { name: 'Focus Mode' }))
    expect(screen.queryByPlaceholderText('New folder...')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Exit Focus' }))
    expect(screen.getByPlaceholderText('New folder...')).toBeInTheDocument()

    // Duplicate note creates copy
    const dupButtons = screen.getAllByRole('button', { name: 'Duplicate' })
    fireEvent.click(dupButtons[0])
    expect(screen.getByText(/Sprint Plan \(Copy\)/)).toBeInTheDocument()
  })
})
