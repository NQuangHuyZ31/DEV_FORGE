// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import '@/core/i18n'
import { useAuth } from '@/core/hooks/useAuth'
import { adminApi } from '@/core/services/admin/adminApi'
import type { AuthUser } from '@/core/types/auth'
import { AdminConsolePage } from '../AdminConsolePage'

vi.mock('@/core/hooks/useAuth', () => ({ useAuth: vi.fn() }))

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

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const makeAuthValue = (role: string) => ({
  user: {
    id: 1,
    name: 'User',
    email: 'u@example.com',
    avatar: null,
    role,
    two_factor_enabled: false,
    two_factor_feature_enabled: false,
    has_google: false,
  } as AuthUser,
  token: 'tok',
  loading: false,
  login: vi.fn(),
  register: vi.fn(),
  verifyTwoFactor: vi.fn(),
  completeOAuthToken: vi.fn(),
  refreshUser: vi.fn(),
  logout: vi.fn(),
})

describe('AdminConsolePage', () => {
  it('hides admin console from non-admin users', () => {
    vi.mocked(useAuth).mockReturnValue(makeAuthValue('user'))
    render(
      <MemoryRouter>
        <AdminConsolePage />
      </MemoryRouter>,
    )
    expect(screen.queryByText(/Admin Console/i)).not.toBeInTheDocument()
  })

  it('loads overview and top tools for admin users', async () => {
    vi.mocked(useAuth).mockReturnValue(makeAuthValue('admin'))
    vi.spyOn(adminApi, 'getOverview').mockResolvedValue({
      total_users: 42,
      new_users_7d: 5,
      tool_events_7d: 120,
      open_tickets: 3,
      top_tools: [{ tool_id: 'json-formatter', hits: 88 }],
    })
    vi.spyOn(adminApi, 'listTickets').mockResolvedValue([])
    vi.spyOn(adminApi, 'listAuditLogs').mockResolvedValue([])
    vi.spyOn(adminApi, 'listUsers').mockResolvedValue([])

    render(
      <MemoryRouter>
        <AdminConsolePage />
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByText('42')).toBeInTheDocument()
      expect(screen.getByText('88')).toBeInTheDocument()
    })
  })
})
