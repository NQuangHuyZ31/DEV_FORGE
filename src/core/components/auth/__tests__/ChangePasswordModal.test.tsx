// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ChangePasswordModal } from '../ChangePasswordModal'

let mockHasPassword = true

vi.mock('@/core/hooks/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: 1,
      name: 'Huy',
      email: 'huy@dev.io',
      avatar: null,
      two_factor_enabled: false,
      two_factor_feature_enabled: true,
      has_google: false,
      has_password: mockHasPassword,
    },
    refreshUser: vi.fn(),
  }),
}))

describe('ChangePasswordModal', () => {
  it('shows current password field when user already has a password', () => {
    mockHasPassword = true
    render(<ChangePasswordModal open onClose={vi.fn()} />)

    expect(screen.getByText('Current Password')).toBeTruthy()
    expect(screen.getByText('New Password')).toBeTruthy()
    expect(screen.getByText('Confirm New Password')).toBeTruthy()
  })

  it('hides current password field and shows Google hint when user has no password', () => {
    mockHasPassword = false
    render(<ChangePasswordModal open onClose={vi.fn()} />)

    expect(screen.queryByText('Current Password')).toBeNull()
    expect(screen.getByText(/Google Sign-In/i)).toBeTruthy()
    expect(screen.getByText('New Password')).toBeTruthy()
  })
})
