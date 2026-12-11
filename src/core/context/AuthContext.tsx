import React, { useCallback, useEffect, useState } from 'react'
import {
  AUTH_REFRESH_TOKEN_STORAGE_KEY,
  AUTH_TOKEN_STORAGE_KEY,
  authApi,
  clearStoredAuthTokens,
  setSessionExpiredHandler,
} from '@/core/services/auth/authApi'
import type { AuthTokenPayload, AuthUser, LoginResponse } from '@/core/types/auth'
import { getStorageItem, setStorageItem } from '@/core/utils/storage'
import { AuthContext } from './authContextDef'

function readStoredToken(): string | null {
  const val = getStorageItem(AUTH_TOKEN_STORAGE_KEY)
  return val ? val : null
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => readStoredToken())
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState<boolean>(() => Boolean(readStoredToken()))

  const applySession = useCallback((nextToken: string, nextUser: AuthUser, nextRefreshToken?: string | null) => {
    setStorageItem(AUTH_TOKEN_STORAGE_KEY, nextToken)
    if (nextRefreshToken) {
      setStorageItem(AUTH_REFRESH_TOKEN_STORAGE_KEY, nextRefreshToken)
    }
    setToken(nextToken)
    setUser(nextUser)
  }, [])

  const clearSession = useCallback(() => {
    clearStoredAuthTokens()
    setToken(null)
    setUser(null)
  }, [])

  useEffect(() => {
    setSessionExpiredHandler(clearSession)
    return () => setSessionExpiredHandler(null)
  }, [clearSession])

  const refreshUser = useCallback(async () => {
    if (!readStoredToken()) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const me = await authApi.me()
      setUser(me)
    } catch {
      clearSession()
    } finally {
      setLoading(false)
    }
  }, [clearSession])

  useEffect(() => {
    if (!readStoredToken()) return
    let active = true
    void authApi
      .me()
      .then((me) => {
        if (active) setUser(me)
      })
      .catch(() => {
        if (active) clearSession()
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [clearSession])

  const login = async (email: string, password: string): Promise<LoginResponse> => {
    const res = await authApi.login({ email, password })
    if (!res.requires_2fa && res.access_token && res.user) {
      applySession(res.access_token, res.user, res.refresh_token)
    }
    return res
  }

  const register = async (
    name: string,
    email: string,
    password: string,
    passwordConfirmation: string,
  ): Promise<AuthTokenPayload> => {
    const res = await authApi.register({
      name,
      email,
      password,
      password_confirmation: passwordConfirmation,
    })
    applySession(res.access_token, res.user, res.refresh_token)
    return res
  }

  const verifyTwoFactor = async (challengeToken: string, code: string): Promise<AuthTokenPayload> => {
    const res = await authApi.verifyTwoFactorChallenge({ challenge_token: challengeToken, code })
    applySession(res.access_token, res.user, res.refresh_token)
    return res
  }

  const completeOAuthToken = async (accessToken: string, refreshToken?: string | null): Promise<AuthUser> => {
    setStorageItem(AUTH_TOKEN_STORAGE_KEY, accessToken)
    if (refreshToken) {
      setStorageItem(AUTH_REFRESH_TOKEN_STORAGE_KEY, refreshToken)
    }
    setToken(accessToken)
    const me = await authApi.me()
    setUser(me)
    return me
  }

  const logout = async (): Promise<void> => {
    try {
      const refreshToken = getStorageItem(AUTH_REFRESH_TOKEN_STORAGE_KEY)
      if (token) await authApi.logout(refreshToken)
    } finally {
      clearSession()
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        verifyTwoFactor,
        completeOAuthToken,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
