import axios from 'axios'
import type {
  AuthConfig,
  AuthTokenPayload,
  AuthUser,
  LoginResponse,
  TwoFactorSetupData,
} from '@/core/types/auth'
import { getStorageItem } from '@/core/utils/storage'

export const AUTH_TOKEN_STORAGE_KEY = 'devforge_jwt'

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ??
  'http://localhost:8000/api'

interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
}

const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

http.interceptors.request.use((config) => {
  const token = getStorageItem(AUTH_TOKEN_STORAGE_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export const authApi = {
  getGoogleLoginUrl(): string {
    return `${API_BASE_URL}/auth/google-auth/redirect`
  },

  async getConfig(): Promise<AuthConfig> {
    const res = await http.get<ApiEnvelope<AuthConfig>>('/auth/auth/config')
    return res.data.data
  },

  async register(payload: {
    name: string
    email: string
    password: string
    password_confirmation: string
  }): Promise<AuthTokenPayload> {
    const res = await http.post<ApiEnvelope<AuthTokenPayload>>('/auth/auth/register', payload)
    return res.data.data
  },

  async login(payload: { email: string; password: string }): Promise<LoginResponse> {
    const res = await http.post<ApiEnvelope<LoginResponse>>('/auth/auth/login', payload)
    return res.data.data
  },

  async verifyTwoFactorChallenge(payload: {
    challenge_token: string
    code: string
  }): Promise<AuthTokenPayload> {
    const res = await http.post<ApiEnvelope<AuthTokenPayload>>('/auth/two-factor/verify-challenge', payload)
    return res.data.data
  },

  async me(): Promise<AuthUser> {
    const res = await http.get<ApiEnvelope<AuthUser>>('/auth/auth/me')
    return res.data.data
  },

  async logout(): Promise<void> {
    await http.post('/auth/auth/logout')
  },

  async setupTwoFactor(): Promise<TwoFactorSetupData> {
    const res = await http.post<ApiEnvelope<TwoFactorSetupData>>('/auth/two-factor/setup')
    return res.data.data
  },

  async confirmTwoFactor(code: string): Promise<{ recovery_codes: string[] }> {
    const res = await http.post<ApiEnvelope<{ recovery_codes: string[] }>>('/auth/two-factor/confirm', { code })
    return res.data.data
  },

  async disableTwoFactor(code: string): Promise<void> {
    await http.post('/auth/two-factor/disable', { code })
  },
}
