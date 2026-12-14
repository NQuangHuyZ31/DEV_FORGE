// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthContext, type AuthContextValue } from '@/core/context/authContextDef'
import { AuthPage } from '../AuthPage'
import { GuestOnly } from '../GuestOnly'
import { RequireAuth } from '../RequireAuth'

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

const SAMPLE_USER = {
  id: 1,
  name: 'Dev User',
  email: 'dev@devforge.local',
  avatar: null,
  two_factor_enabled: false,
  two_factor_feature_enabled: true,
  has_google: false,
}

describe('Auth Route Guards', () => {
  it('redirects unauthenticated users from RequireAuth to /login', () => {
    render(
      <MemoryRouter initialEntries={['/collections']}>
        <AuthContext.Provider value={makeMockAuth({ user: null, loading: false })}>
          <Routes>
            <Route path="/login" element={<AuthPage />} />
            <Route path="/collections" element={<RequireAuth><div>Protected Collections</div></RequireAuth>} />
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
        <AuthContext.Provider value={makeMockAuth({ user: SAMPLE_USER, loading: false })}>
          <Routes>
            <Route path="/login" element={<AuthPage />} />
            <Route path="/collections" element={<RequireAuth><div>Protected Collections</div></RequireAuth>} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>,
    )

    expect(screen.getByText('Protected Collections')).toBeInTheDocument()
  })

  it('redirects authenticated users away from /login via GuestOnly', () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthContext.Provider value={makeMockAuth({ user: SAMPLE_USER, loading: false })}>
          <Routes>
            <Route path="/login" element={<GuestOnly><AuthPage /></GuestOnly>} />
            <Route path="/json-formatter" element={<div>Workspace Home</div>} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>,
    )

    expect(screen.getByText('Workspace Home')).toBeInTheDocument()
    expect(screen.queryByText('DevForge Account')).not.toBeInTheDocument()
  })
})
