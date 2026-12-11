// @vitest-environment jsdom
import { AxiosError, AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  AUTH_REFRESH_TOKEN_STORAGE_KEY,
  AUTH_TOKEN_STORAGE_KEY,
  authApi,
  authHttp,
  clearStoredAuthTokens,
  setSessionExpiredHandler,
} from '../authApi'

function make401Error(config: InternalAxiosRequestConfig): AxiosError {
  return new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null, {
    status: 401,
    statusText: 'Unauthorized',
    headers: {},
    config,
    data: { success: false, message: 'Unauthenticated' },
  })
}

describe('authApi refresh interceptor', () => {
  const originalAdapter = authHttp.defaults.adapter

  beforeEach(() => {
    clearStoredAuthTokens()
    setSessionExpiredHandler(null)
  })

  afterEach(() => {
    authHttp.defaults.adapter = originalAdapter
    clearStoredAuthTokens()
    setSessionExpiredHandler(null)
    vi.restoreAllMocks()
  })

  it('refreshes expired access token once for concurrent 401 requests and retries', async () => {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'expired-access')
    localStorage.setItem(AUTH_REFRESH_TOKEN_STORAGE_KEY, 'valid-refresh')

    let refreshCalls = 0
    const adapter: AxiosAdapter = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        refreshCalls += 1
        return {
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
          data: {
            success: true,
            message: 'Refreshed',
            data: {
              access_token: 'fresh-access',
              refresh_token: 'fresh-refresh',
              token_type: 'Bearer',
              expires_in: 3600,
              user: { id: 1, name: 'Dev', email: 'dev@test.io', avatar: null, two_factor_enabled: false, two_factor_feature_enabled: true, has_google: false },
            },
          },
        }
      }

      const authHeader = AxiosHeaders.from(config.headers).get('Authorization')
      if (authHeader === 'Bearer expired-access') {
        throw make401Error(config)
      }

      return {
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
        data: {
          success: true,
          message: 'OK',
          data: { id: 1, name: 'Dev', email: 'dev@test.io', avatar: null, two_factor_enabled: false, two_factor_feature_enabled: true, has_google: false },
        },
      }
    }

    authHttp.defaults.adapter = adapter

    const [u1, u2] = await Promise.all([authApi.me(), authApi.me()])
    expect(refreshCalls).toBe(1)
    expect(u1.email).toBe('dev@test.io')
    expect(u2.email).toBe('dev@test.io')
    expect(localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBe('fresh-access')
    expect(localStorage.getItem(AUTH_REFRESH_TOKEN_STORAGE_KEY)).toBe('fresh-refresh')
  })

  it('clears tokens and invokes sessionExpired handler when refresh fails', async () => {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'expired-access')
    localStorage.setItem(AUTH_REFRESH_TOKEN_STORAGE_KEY, 'expired-refresh')

    const onExpired = vi.fn()
    setSessionExpiredHandler(onExpired)

    authHttp.defaults.adapter = async (config) => {
      throw make401Error(config)
    }

    await expect(authApi.me()).rejects.toThrow()
    expect(onExpired).toHaveBeenCalledTimes(1)
    expect(localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBeNull()
    expect(localStorage.getItem(AUTH_REFRESH_TOKEN_STORAGE_KEY)).toBeNull()
  })
})
