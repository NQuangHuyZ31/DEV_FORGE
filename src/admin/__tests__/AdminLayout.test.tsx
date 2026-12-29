// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import '@/core/i18n'
import { useAuth } from '@/core/hooks/useAuth'
import { ThemeProvider } from '@/core/context/ThemeContext'
import type { AuthUser } from '@/core/types/auth'
import { AdminLayout } from '../layout/AdminLayout'
import { adminApi } from '../services/adminApi'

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
    name: 'Admin',
    email: 'admin@example.com',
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

describe('AdminLayout', () => {
  it('hides admin layout from non-admin users', () => {
    vi.mocked(useAuth).mockReturnValue(makeAuthValue('user'))
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={['/admin']}>
          <AdminLayout />
        </MemoryRouter>
      </ThemeProvider>,
    )
    expect(screen.queryByText(/Admin Console/i)).not.toBeInTheDocument()
  })

  it('renders dedicated sidebar, header, and overview stats for admin users', async () => {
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
      <ThemeProvider>
        <MemoryRouter initialEntries={['/admin']}>
          <AdminLayout />
        </MemoryRouter>
      </ThemeProvider>,
    )

    await waitFor(() => {
      expect(screen.getAllByText(/Admin Console/i).length).toBeGreaterThan(0)
      expect(screen.getByText('42')).toBeInTheDocument()
      expect(screen.getByText('88')).toBeInTheDocument()
    })
  })

  it('renders maintenance and global theme settings on /admin/settings', async () => {
    vi.mocked(useAuth).mockReturnValue(makeAuthValue('admin'))
    vi.spyOn(adminApi, 'getOverview').mockResolvedValue({
      total_users: 1, new_users_7d: 0, tool_events_7d: 0, open_tickets: 0, top_tools: [],
    })
    vi.spyOn(adminApi, 'listTickets').mockResolvedValue([])
    vi.spyOn(adminApi, 'listAuditLogs').mockResolvedValue([])
    vi.spyOn(adminApi, 'listUsers').mockResolvedValue([])

    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={['/admin/settings']}>
          <AdminLayout />
        </MemoryRouter>
      </ThemeProvider>,
    )

    await waitFor(() => {
      expect(screen.getByText(/Global Website Theme/i)).toBeInTheDocument()
      expect(screen.getByText(/Website Maintenance Mode/i)).toBeInTheDocument()
    })
  })
})
