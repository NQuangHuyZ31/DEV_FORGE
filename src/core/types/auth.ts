import type { ToolId } from '@/core/types/tools'

export interface UiPreferences {
  pinned_tools?: ToolId[]
  collapsed_groups?: string[]
}

export interface AuthUser {
  id: number
  name: string
  email: string
  role?: 'admin' | 'user' | string
  avatar: string | null
  two_factor_enabled: boolean
  two_factor_feature_enabled: boolean
  has_google: boolean
  has_password?: boolean
  ui_preferences?: UiPreferences | null
}

export interface AuthConfig {
  two_factor_enabled: boolean
  google_oauth_enabled: boolean
}

export interface AuthTokenPayload {
  access_token: string
  refresh_token?: string
  token_type: string
  expires_in: number
  user: AuthUser
}

export interface LoginResponse {
  requires_2fa: boolean
  challenge_token?: string
  access_token?: string
  refresh_token?: string
  token_type?: string
  expires_in?: number
  user?: AuthUser
}

export interface TwoFactorSetupData {
  secret: string
  otpauth_url: string
}
