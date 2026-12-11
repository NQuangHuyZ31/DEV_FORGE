import React, { useCallback, useEffect, useState } from 'react'
import { isAxiosError } from 'axios'
import { AUTH_TOKEN_STORAGE_KEY, authApi } from '@/core/services/auth/authApi'
import type { AuthTokenPayload, AuthUser, LoginResponse } from '@/core/types/auth'
import { getStorageItem, setStorageItem } from '@/core/utils/storage'
import { AuthContext } from './authContextDef'

function readStoredToken(): string | null {
  const val = getStorageItem(AUTH_TOKEN_STORAGE_KEY)
  return val ? val : null
}

function clearStoredToken(): void {
  try {
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY)
  } catch {
    setStorageItem(AUTH_TOKEN_STORAGE_KEY, '')
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => readStoredToken())
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState<boolean>(() => Boolean(readStoredToken()))

  const applySession = useCallback((nextToken: string, nextUser: AuthUser) => {
    setStorageItem(AUTH_TOKEN_STORAGE_KEY, nextToken)
    setToken(nextToken)
    setUser(nextUser)
  }, [])

  const clearSession = useCallback(() => {
    clearStoredToken()
    setToken(null)
    setUser(null)
  }, [])

  const refreshUser = useCallback(async () => {
    if (!readStoredToken()) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const me = await authApi.me()
      setUser(me)
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 401) {
        clearSession()
      }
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
      .catch((err) => {
        if (active && isAxiosError(err) && err.response?.status === 401) {
          clearSession()
        }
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
      applySession(res.access_token, res.user)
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
    applySession(res.access_token, res.user)
    return res
  }

  const verifyTwoFactor = async (challengeToken: string, code: string): Promise<AuthTokenPayload> => {
    const res = await authApi.verifyTwoFactorChallenge({ challenge_token: challengeToken, code })
    applySession(res.access_token, res.user)
    return res
  }

  const completeOAuthToken = async (accessToken: string): Promise<AuthUser> => {
    setStorageItem(AUTH_TOKEN_STORAGE_KEY, accessToken)
    setToken(accessToken)
    const me = await authApi.me()
    setUser(me)
    return me
  }

  const logout = async (): Promise<void> => {
    try {
      if (token) await authApi.logout()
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
