import axios, { type InternalAxiosRequestConfig } from 'axios'
import type {
  AuthConfig,
  AuthTokenPayload,
  AuthUser,
  LoginResponse,
  TwoFactorSetupData,
} from '@/core/types/auth'
import { getStorageItem, setStorageItem } from '@/core/utils/storage'

export const AUTH_TOKEN_STORAGE_KEY = 'devforge_jwt'
export const AUTH_REFRESH_TOKEN_STORAGE_KEY = 'devforge_refresh_jwt'

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ??
  'http://localhost:8000/api'

interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

const SKIP_REFRESH_PATHS = [
  '/auth/auth/login',
  '/auth/auth/register',
  '/auth/auth/refresh',
  '/auth/two-factor/verify-challenge',
]

let refreshInFlight: Promise<string | null> | null = null
let onSessionExpired: (() => void) | null = null

export function setSessionExpiredHandler(handler: (() => void) | null): void {
  onSessionExpired = handler
}

export function clearStoredAuthTokens(): void {
  try {
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY)
    localStorage.removeItem(AUTH_REFRESH_TOKEN_STORAGE_KEY)
  } catch {
    setStorageItem(AUTH_TOKEN_STORAGE_KEY, '')
    setStorageItem(AUTH_REFRESH_TOKEN_STORAGE_KEY, '')
  }
}

export const authHttp = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

authHttp.interceptors.request.use((config) => {
  const token = getStorageItem(AUTH_TOKEN_STORAGE_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

async function performTokenRefresh(): Promise<string | null> {
  const refreshToken = getStorageItem(AUTH_REFRESH_TOKEN_STORAGE_KEY)
  if (!refreshToken) return null

  try {
    const res = await authHttp.post<ApiEnvelope<AuthTokenPayload>>('/auth/auth/refresh', {
      refresh_token: refreshToken,
    })
    const payload = res.data.data
    setStorageItem(AUTH_TOKEN_STORAGE_KEY, payload.access_token)
    if (payload.refresh_token) {
      setStorageItem(AUTH_REFRESH_TOKEN_STORAGE_KEY, payload.refresh_token)
    }
    return payload.access_token
  } catch {
    clearStoredAuthTokens()
    onSessionExpired?.()
    return null
  }
}

authHttp.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401 || !error.config) {
      return Promise.reject(error)
    }

    const originalRequest = error.config as RetryableRequestConfig
    const url = originalRequest.url ?? ''
    if (originalRequest._retry || SKIP_REFRESH_PATHS.some((path) => url.includes(path))) {
      return Promise.reject(error)
    }

    if (!getStorageItem(AUTH_REFRESH_TOKEN_STORAGE_KEY)) {
      return Promise.reject(error)
    }

    originalRequest._retry = true
    if (!refreshInFlight) {
      refreshInFlight = performTokenRefresh().finally(() => {
        refreshInFlight = null
      })
    }

    const newAccessToken = await refreshInFlight
    if (!newAccessToken) {
      return Promise.reject(error)
    }

    originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
    return authHttp(originalRequest)
  },
)

export const authApi = {
  getGoogleLoginUrl(): string {
    return `${API_BASE_URL}/auth/google-auth/redirect`
  },

  async getConfig(): Promise<AuthConfig> {
    const res = await authHttp.get<ApiEnvelope<AuthConfig>>('/auth/auth/config')
    return res.data.data
  },

  async register(payload: {
    name: string
    email: string
    password: string
    password_confirmation: string
  }): Promise<AuthTokenPayload> {
    const res = await authHttp.post<ApiEnvelope<AuthTokenPayload>>('/auth/auth/register', payload)
    return res.data.data
  },

  async login(payload: { email: string; password: string }): Promise<LoginResponse> {
    const res = await authHttp.post<ApiEnvelope<LoginResponse>>('/auth/auth/login', payload)
    return res.data.data
  },

  async refresh(refreshToken: string): Promise<AuthTokenPayload> {
    const res = await authHttp.post<ApiEnvelope<AuthTokenPayload>>('/auth/auth/refresh', {
      refresh_token: refreshToken,
    })
    return res.data.data
  },

  async verifyTwoFactorChallenge(payload: {
    challenge_token: string
    code: string
  }): Promise<AuthTokenPayload> {
    const res = await authHttp.post<ApiEnvelope<AuthTokenPayload>>('/auth/two-factor/verify-challenge', payload)
    return res.data.data
  },

  async me(): Promise<AuthUser> {
    const res = await authHttp.get<ApiEnvelope<AuthUser>>('/auth/auth/me')
    return res.data.data
  },

  async logout(refreshToken?: string | null): Promise<void> {
    await authHttp.post('/auth/auth/logout', refreshToken ? { refresh_token: refreshToken } : {})
  },

  async setupTwoFactor(): Promise<TwoFactorSetupData> {
    const res = await authHttp.post<ApiEnvelope<TwoFactorSetupData>>('/auth/two-factor/setup')
    return res.data.data
  },

  async confirmTwoFactor(code: string): Promise<{ recovery_codes: string[] }> {
    const res = await authHttp.post<ApiEnvelope<{ recovery_codes: string[] }>>('/auth/two-factor/confirm', { code })
    return res.data.data
  },

  async disableTwoFactor(code: string): Promise<void> {
    await authHttp.post('/auth/two-factor/disable', { code })
  },
}
