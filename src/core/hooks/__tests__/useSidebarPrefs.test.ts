// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useSidebarPrefs } from '../useSidebarPrefs'
import { useAuth } from '@/core/hooks/useAuth'
import { authApi } from '@/core/services/auth/authApi'
import type { AuthUser } from '@/core/types/auth'

vi.mock('@/core/hooks/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('@/core/services/auth/authApi', () => ({
  authApi: { updatePreferences: vi.fn().mockResolvedValue({}) },
}))

const makeUser = (id: number, ui_preferences: AuthUser['ui_preferences'] = null): AuthUser => ({
  id,
  name: `User ${id}`,
  email: `u${id}@example.com`,
  avatar: null,
  two_factor_enabled: false,
  two_factor_feature_enabled: false,
  has_google: false,
  ui_preferences,
})

const mockAuthUser = (user: AuthUser | null) => {
  vi.mocked(useAuth).mockReturnValue({
    user,
    token: user ? `t${user.id}` : null,
    loading: false,
    login: vi.fn(),
    register: vi.fn(),
    verifyTwoFactor: vi.fn(),
    completeOAuthToken: vi.fn(),
    refreshUser: vi.fn(),
    logout: vi.fn(),
  })
}

describe('useSidebarPrefs', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('hydrates from user.ui_preferences when localStorage is empty and isolates across accounts', () => {
    mockAuthUser(makeUser(1, { pinned_tools: ['json-formatter', 'base64'], collapsed_groups: ['devops'] }))

    const { result, rerender } = renderHook(() => useSidebarPrefs())
    expect(result.current.pinnedIds).toEqual(['json-formatter', 'base64'])
    expect(result.current.collapsedGroups).toEqual(['devops'])

    // Switch to User 2 who has no pinned tools
    mockAuthUser(makeUser(2, null))
    rerender()
    expect(result.current.pinnedIds).toEqual([])
    expect(result.current.collapsedGroups).toEqual([])
  })

  it('persists togglePin to scoped localStorage and backend API when authenticated', () => {
    mockAuthUser(makeUser(5, { pinned_tools: [] }))

    const { result } = renderHook(() => useSidebarPrefs())
    act(() => result.current.togglePin('uuid'))

    expect(result.current.pinnedIds).toEqual(['uuid'])
    expect(JSON.parse(localStorage.getItem('devforge_pinned_tools:user_5') ?? '[]')).toEqual(['uuid'])
    expect(authApi.updatePreferences).toHaveBeenCalledWith({ pinned_tools: ['uuid'] })
  })

  it('synchronizes pinnedIds across separate mounted hook instances in the same tab', () => {
    mockAuthUser(makeUser(7, { pinned_tools: [] }))

    const sidebar = renderHook(() => useSidebarPrefs())
    const home = renderHook(() => useSidebarPrefs())

    act(() => sidebar.result.current.togglePin('base64'))
    expect(sidebar.result.current.pinnedIds).toEqual(['base64'])
    expect(home.result.current.pinnedIds).toEqual(['base64'])

    act(() => home.result.current.togglePin('base64'))
    expect(sidebar.result.current.pinnedIds).toEqual([])
    expect(home.result.current.pinnedIds).toEqual([])
  })
})
