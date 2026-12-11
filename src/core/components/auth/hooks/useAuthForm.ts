import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { useAuth } from '@/core/hooks/useAuth'

interface LocationState {
  from?: {
    pathname?: string
    search?: string
  }
}

function extractError(err: unknown, fallback: string): string {
  if (isAxiosError<{ message?: string }>(err)) {
    return err.response?.data?.message || err.message || fallback
  }
  return err instanceof Error ? err.message : fallback
}

export function useAuthForm() {
  const { login, register, verifyTwoFactor } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as LocationState | null)?.from
  const redirectTarget = from?.pathname ? `${from.pathname}${from.search ?? ''}` : '/'
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [challengeToken, setChallengeToken] = useState<string | null>(null)
  const [otpCode, setOtpCode] = useState('')

  const handleLogin = async (values: { email: string; password: string }) => {
    setSubmitting(true)
    setError(null)
    try {
      const res = await login(values.email, values.password)
      if (res.requires_2fa && res.challenge_token) {
        setChallengeToken(res.challenge_token)
      } else {
        void navigate(redirectTarget, { replace: true })
      }
    } catch (err) {
      setError(extractError(err, 'Invalid credentials'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleRegister = async (values: {
    name: string
    email: string
    password: string
    confirm: string
  }) => {
    setSubmitting(true)
    setError(null)
    try {
      await register(values.name, values.email, values.password, values.confirm)
      void navigate(redirectTarget, { replace: true })
    } catch (err) {
      setError(extractError(err, 'Registration failed'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleVerify2FA = async () => {
    if (!challengeToken || !otpCode.trim()) return
    setSubmitting(true)
    setError(null)
    try {
      await verifyTwoFactor(challengeToken, otpCode)
      void navigate(redirectTarget, { replace: true })
    } catch (err) {
      setError(extractError(err, 'Invalid 2FA code'))
    } finally {
      setSubmitting(false)
    }
  }

  const resetChallenge = () => {
    setChallengeToken(null)
    setOtpCode('')
    setError(null)
  }

  return {
    submitting,
    error,
    challengeToken,
    otpCode,
    setOtpCode,
    handleLogin,
    handleRegister,
    handleVerify2FA,
    resetChallenge,
  }
}
