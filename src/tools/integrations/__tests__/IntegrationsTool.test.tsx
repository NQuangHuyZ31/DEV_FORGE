// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import '@/core/i18n'
import { AuthProvider } from '@/core/context/AuthContext'
import { createAppStore } from '@/core/store/store'
import { IntegrationsTool } from '../IntegrationsTool'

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
      matches: false, media: query, onchange: null,
      addListener: () => {}, removeListener: () => {},
      addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false,
    })
  }
})

afterEach(() => { cleanup() })

describe('IntegrationsTool', () => {
  it('prompts guests to sign in and connect GitHub on /integrations', () => {
    render(<Provider store={createAppStore()}><AuthProvider><MemoryRouter initialEntries={['/integrations']}><IntegrationsTool /></MemoryRouter></AuthProvider></Provider>)
    expect(screen.getByText('GitHub Cockpit')).toBeInTheDocument()
    expect(screen.getByText(/Sign in to connect GitHub/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Load Repository/i })).not.toBeInTheDocument()
  })

  it('renders Connections & Repos view with login prompt for guests', () => {
    render(<Provider store={createAppStore()}><AuthProvider><MemoryRouter initialEntries={['/integrations/connections']}><IntegrationsTool /></MemoryRouter></AuthProvider></Provider>)
    expect(screen.getByText(/Sign in to connect GitHub/i)).toBeInTheDocument()
  })
})
