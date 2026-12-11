import { createContext } from 'react'
import type { AuthTokenPayload, AuthUser, LoginResponse } from '@/core/types/auth'

export interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  loading: boolean
  login: (email: string, password: string) => Promise<LoginResponse>
  register: (name: string, email: string, password: string, passwordConfirmation: string) => Promise<AuthTokenPayload>
  verifyTwoFactor: (challengeToken: string, code: string) => Promise<AuthTokenPayload>
  completeOAuthToken: (accessToken: string, refreshToken?: string | null) => Promise<AuthUser>
  refreshUser: () => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
