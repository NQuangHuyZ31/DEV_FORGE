// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import '@/core/i18n'
import { AuthProvider } from '@/core/context/AuthContext'
import { CloudStorageTool } from '../CloudStorageTool'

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

afterEach(() => cleanup())

describe('CloudStorageTool', () => {
  it('prompts guests to sign in to connect cloud storage', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/cloud-storage']}>
          <CloudStorageTool />
        </MemoryRouter>
      </AuthProvider>,
    )
    expect(screen.getByText(/Sign in to connect Cloud Storage/i)).toBeInTheDocument()
  })
})
