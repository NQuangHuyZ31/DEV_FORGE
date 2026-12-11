// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { AuthContext, type AuthContextValue } from '@/core/context/authContextDef'
import { AuthPage } from '../AuthPage'
import { GuestOnly } from '../GuestOnly'
import { RequireAuth } from '../RequireAuth'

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

function makeMockAuth(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    user: null,
    token: null,
    loading: false,
    login: vi.fn().mockResolvedValue({ requires_2fa: false }),
    register: vi.fn(),
    verifyTwoFactor: vi.fn(),
    completeOAuthToken: vi.fn(),
    refreshUser: vi.fn(),
    logout: vi.fn(),
    ...overrides,
  }
}

describe('AuthPage', () => {
  it('renders Sign In, Create Account, and Google OAuth button', () => {
    render(
      <MemoryRouter>
        <AuthContext.Provider value={makeMockAuth()}>
          <AuthPage />
        </AuthContext.Provider>
      </MemoryRouter>,
    )

    expect(screen.getByText('DevForge Account')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Sign In' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Create Account' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Continue with Google/i })).toBeInTheDocument()
  })

  it('prompts for 2FA code when login returns requires_2fa', async () => {
    const login = vi.fn().mockResolvedValue({
      requires_2fa: true,
      challenge_token: 'challenge-123',
    })

    render(
      <MemoryRouter>
        <AuthContext.Provider value={makeMockAuth({ login })}>
          <AuthPage />
        </AuthContext.Provider>
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByPlaceholderText('you@example.com'), { target: { value: 'a@b.com' } })
    fireEvent.change(screen.getByPlaceholderText('Password'), { target: { value: 'secret123' } })
    fireEvent.click(screen.getByRole('button', { name: /^Sign In$/i }))

    await waitFor(() => {
      expect(screen.getByText('Two-Factor Authentication Required')).toBeInTheDocument()
      expect(screen.getAllByRole('textbox')).toHaveLength(6)
    })

    fireEvent.click(screen.getByRole('button', { name: /Use a recovery code instead/i }))
    expect(screen.getByPlaceholderText('XXXX-XXXX recovery code')).toBeInTheDocument()
  })

  it('redirects unauthenticated users from RequireAuth to /login', () => {
    render(
      <MemoryRouter initialEntries={['/collections']}>
        <AuthContext.Provider value={makeMockAuth({ user: null, loading: false })}>
          <Routes>
            <Route path="/login" element={<AuthPage />} />
            <Route
              path="/collections"
              element={
                <RequireAuth>
                  <div>Protected Collections</div>
                </RequireAuth>
              }
            />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>,
    )

    expect(screen.getByText('DevForge Account')).toBeInTheDocument()
    expect(screen.queryByText('Protected Collections')).not.toBeInTheDocument()
  })

  it('renders protected content inside RequireAuth when user is authenticated', () => {
    render(
      <MemoryRouter initialEntries={['/collections']}>
        <AuthContext.Provider
          value={makeMockAuth({
            user: {
              id: 1,
              name: 'Dev User',
              email: 'dev@devforge.local',
              avatar: null,
              two_factor_enabled: false,
              two_factor_feature_enabled: true,
              has_google: false,
            },
            loading: false,
          })}
        >
          <Routes>
            <Route path="/login" element={<AuthPage />} />
            <Route
              path="/collections"
              element={
                <RequireAuth>
                  <div>Protected Collections</div>
                </RequireAuth>
              }
            />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>,
    )

    expect(screen.getByText('Protected Collections')).toBeInTheDocument()
  })

  it('redirects authenticated users away from /login via GuestOnly', () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthContext.Provider
          value={makeMockAuth({
            user: {
              id: 1,
              name: 'Dev User',
              email: 'dev@devforge.local',
              avatar: null,
              two_factor_enabled: false,
              two_factor_feature_enabled: true,
              has_google: false,
            },
            loading: false,
          })}
        >
          <Routes>
            <Route
              path="/login"
              element={
                <GuestOnly>
                  <AuthPage />
                </GuestOnly>
              }
            />
            <Route path="/json-formatter" element={<div>Workspace Home</div>} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>,
    )

    expect(screen.getByText('Workspace Home')).toBeInTheDocument()
    expect(screen.queryByText('DevForge Account')).not.toBeInTheDocument()
  })
})
