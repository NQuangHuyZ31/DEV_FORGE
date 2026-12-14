import axios, { type InternalAxiosRequestConfig } from 'axios'
import type { AuthTokenPayload } from '@/core/types/auth'
import { getStorageItem, setStorageItem } from '@/core/utils/storage'

export const AUTH_TOKEN_STORAGE_KEY = 'devforge_jwt'
export const AUTH_REFRESH_TOKEN_STORAGE_KEY = 'devforge_refresh_jwt'

const RAW_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim().replace(/\/$/, '')
export const API_BASE_URL = RAW_API_BASE_URL || (import.meta.env.PROD ? '' : 'http://localhost:8000/api')

export function ensureApiConfigured(): void {
  if (!API_BASE_URL) {
    throw new Error('VITE_API_BASE_URL is not configured for production.')
  }
}

export interface ApiEnvelope<T> {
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

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  ensureApiConfigured()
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
    const res = await apiClient.post<ApiEnvelope<AuthTokenPayload>>('/auth/auth/refresh', {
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

apiClient.interceptors.response.use(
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
    return apiClient(originalRequest)
  },
)
