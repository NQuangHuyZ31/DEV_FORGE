// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { AuthContext, type AuthContextValue } from '@/core/context/authContextDef'
import { createAppStore } from '@/core/store/store'
import { collectionApi } from '../services/collectionApi'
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
    <Provider store={createAppStore()}>
      <MemoryRouter initialEntries={[path]}>
        <ApiClientTool />
      </MemoryRouter>
    </Provider>,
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
    expect(screen.getByText(/Environments \(/)).toBeInTheDocument()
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

  it('hides cloud folders immediately upon logout without leaking into guest localStorage', async () => {
    vi.spyOn(collectionApi, 'getStore').mockResolvedValueOnce({
      folders: [{ id: '99', name: 'Secret Cloud Folder', createdAt: '' }],
      requests: [],
    })

    const authedCtx = { user: { id: 1, name: 'Huy', email: 'huy@dev.local', role: 'user' } } as unknown as AuthContextValue
    const guestCtx = { user: null } as unknown as AuthContextValue

    const testStore = createAppStore()
    const { rerender } = render(
      <Provider store={testStore}>
        <AuthContext.Provider value={authedCtx}>
          <MemoryRouter initialEntries={['/api-client/collections']}>
            <ApiClientTool />
          </MemoryRouter>
        </AuthContext.Provider>
      </Provider>,
    )

    await waitFor(() => {
      expect(screen.getByText('Secret Cloud Folder')).toBeInTheDocument()
    })

    rerender(
      <Provider store={testStore}>
        <AuthContext.Provider value={guestCtx}>
          <MemoryRouter initialEntries={['/api-client/collections']}>
            <ApiClientTool />
          </MemoryRouter>
        </AuthContext.Provider>
      </Provider>,
    )

    expect(screen.queryByText('Secret Cloud Folder')).not.toBeInTheDocument()
    expect(screen.getByText('Local Storage')).toBeInTheDocument()
  })

  it('creates a nested subfolder and a new environment profile', () => {
    renderWithRoute('/api-client/collections')
    fireEvent.click(screen.getByRole('button', { name: 'Add subfolder to General' }))
    fireEvent.change(screen.getByPlaceholderText('New subfolder name...'), { target: { value: 'Auth v2' } })
    fireEvent.click(screen.getByText('Add'))
    expect(screen.getByText('Auth v2')).toBeInTheDocument()

    cleanup()
    renderWithRoute('/api-client/environments')
    fireEvent.change(screen.getByPlaceholderText('New profile (e.g. Staging)...'), { target: { value: 'Staging' } })
    fireEvent.click(screen.getByText('Create'))
    expect(screen.getAllByText('Staging').length).toBeGreaterThan(0)
  })

  it('pre-selects the clicked folder when opening Save Request modal from Collections', () => {
    renderWithRoute('/api-client/collections')
    fireEvent.change(screen.getByPlaceholderText('New folder name...'), { target: { value: 'Orders API' } })
    fireEvent.click(screen.getByText('Add'))
    fireEvent.click(screen.getByText('Orders API'))
    fireEvent.click(screen.getByText('Save Current Request'))

    expect(screen.getByText('Save Request to Folder')).toBeInTheDocument()
    const modal = document.querySelector('.ant-modal') as HTMLElement
    expect(within(modal).getByText('Orders API')).toBeInTheDocument()
  })
})
