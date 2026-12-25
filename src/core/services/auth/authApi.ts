import {
  API_BASE_URL,
  AUTH_REFRESH_TOKEN_STORAGE_KEY,
  AUTH_TOKEN_STORAGE_KEY,
  apiClient,
  clearStoredAuthTokens,
  ensureApiConfigured,
  setSessionExpiredHandler,
  type ApiEnvelope,
} from '@/core/services/http/apiClient'
import type {
  AuthConfig,
  AuthTokenPayload,
  AuthUser,
  LoginResponse,
  TwoFactorSetupData,
  UiPreferences,
} from '@/core/types/auth'

export {
  AUTH_REFRESH_TOKEN_STORAGE_KEY,
  AUTH_TOKEN_STORAGE_KEY,
  apiClient as authHttp,
  clearStoredAuthTokens,
  setSessionExpiredHandler,
}

export const authApi = {
  getGoogleLoginUrl(): string {
    ensureApiConfigured()
    return `${API_BASE_URL}/auth/google-auth/redirect`
  },

  async getConfig(): Promise<AuthConfig> {
    const res = await apiClient.get<ApiEnvelope<AuthConfig>>('/auth/auth/config')
    return res.data.data
  },

  async register(payload: {
    name: string
    email: string
    password: string
    password_confirmation: string
  }): Promise<AuthTokenPayload> {
    const res = await apiClient.post<ApiEnvelope<AuthTokenPayload>>('/auth/auth/register', payload)
    return res.data.data
  },

  async login(payload: { email: string; password: string }): Promise<LoginResponse> {
    const res = await apiClient.post<ApiEnvelope<LoginResponse>>('/auth/auth/login', payload)
    return res.data.data
  },

  async refresh(refreshToken: string): Promise<AuthTokenPayload> {
    const res = await apiClient.post<ApiEnvelope<AuthTokenPayload>>('/auth/auth/refresh', {
      refresh_token: refreshToken,
    })
    return res.data.data
  },

  async verifyTwoFactorChallenge(payload: {
    challenge_token: string
    code: string
  }): Promise<AuthTokenPayload> {
    const res = await apiClient.post<ApiEnvelope<AuthTokenPayload>>('/auth/two-factor/verify-challenge', payload)
    return res.data.data
  },

  async me(): Promise<AuthUser> {
    const res = await apiClient.get<ApiEnvelope<AuthUser>>('/auth/auth/me')
    return res.data.data
  },

  async logout(refreshToken?: string | null): Promise<void> {
    await apiClient.post('/auth/auth/logout', refreshToken ? { refresh_token: refreshToken } : {})
  },

  async setupTwoFactor(): Promise<TwoFactorSetupData> {
    const res = await apiClient.post<ApiEnvelope<TwoFactorSetupData>>('/auth/two-factor/setup')
    return res.data.data
  },

  async confirmTwoFactor(code: string): Promise<{ recovery_codes: string[] }> {
    const res = await apiClient.post<ApiEnvelope<{ recovery_codes: string[] }>>('/auth/two-factor/confirm', { code })
    return res.data.data
  },

  async disableTwoFactor(code: string): Promise<void> {
    await apiClient.post('/auth/two-factor/disable', { code })
  },

  async changePassword(payload: {
    current_password?: string
    password: string
    password_confirmation: string
  }): Promise<{ user: AuthUser }> {
    const res = await apiClient.post<ApiEnvelope<{ user: AuthUser }>>('/auth/auth/change-password', payload)
    return res.data.data
  },

  async updatePreferences(payload: UiPreferences): Promise<{ user: AuthUser }> {
    const res = await apiClient.put<ApiEnvelope<{ user: AuthUser }>>('/auth/auth/preferences', payload)
    return res.data.data
  },
}
