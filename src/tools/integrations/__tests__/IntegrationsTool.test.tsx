// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import '@/core/i18n'
import { AuthProvider } from '@/core/context/AuthContext'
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
  it('renders GitHub Branches & Commits view by default', () => {
    render(<AuthProvider><MemoryRouter initialEntries={['/integrations']}><IntegrationsTool /></MemoryRouter></AuthProvider>)
    expect(screen.getByText('Integrations & GitHub Cockpit')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Load Repository/i })).toBeInTheDocument()
  })

  it('renders Connections & Repos view with login prompt for guests', () => {
    render(<AuthProvider><MemoryRouter initialEntries={['/integrations/connections']}><IntegrationsTool /></MemoryRouter></AuthProvider>)
    expect(screen.getByText(/Sign in to save encrypted GitHub tokens/i)).toBeInTheDocument()
  })
})
